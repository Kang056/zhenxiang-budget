import type {
  AnnualExpenseCategory,
  AnnualFixedExpense,
  BudgetPersistedState,
  ComputedMonthlyRecord,
  MonthlyExpenseRecord,
  MortgageConfig,
} from '@/types/budget';
import { formatInterestRate } from './formatters';

const CSV_HEADERS = [
  '年份/月份',
  '電費',
  '水費',
  '瓦斯費',
  '管理費',
  '電信費',
  '額外支出',
  '單月生活合計',
  '額外支出說明',
  '房貸年利率',
  '房貸',
  '單月含房貸總計',
] as const;

function escapeCsvCell(raw: string | number): string {
  const str = String(raw);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * 產生含 UTF-8 BOM 之 CSV 內容（Excel / Google Sheets 開啟不亂碼）
 */
export function generateMonthlyRecordsCsv(records: readonly ComputedMonthlyRecord[]): string {
  const lines: string[] = [CSV_HEADERS.map(escapeCsvCell).join(',')];
  for (const record of records) {
    const row = [
      record.id,
      record.electricity,
      record.water,
      record.gas,
      record.management,
      record.telecom,
      record.extra,
      record.livingTotal,
      record.extraNote,
      record.mortgageRate === null ? '' : formatInterestRate(record.mortgageRate),
      record.mortgageAmount,
      record.grandTotal,
    ];
    lines.push(row.map(escapeCsvCell).join(','));
  }
  return `\uFEFF${lines.join('\r\n')}`;
}

/**
 * 觸發瀏覽器下載文字檔案（隔離瀏覽器 DOM 操作於此函式）
 */
export function triggerTextFileDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

function isRecordObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toNonNegativeInt(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return 0;
  }
  return Math.round(value);
}

function parseMortgageConfig(raw: unknown): MortgageConfig | null {
  if (!isRecordObject(raw)) {
    return null;
  }
  const principal = raw['principal'];
  const totalMonths = raw['totalMonths'];
  const startYearMonth = raw['startYearMonth'];
  if (
    typeof principal !== 'number' ||
    !Number.isFinite(principal) ||
    principal <= 0 ||
    typeof totalMonths !== 'number' ||
    !Number.isInteger(totalMonths) ||
    totalMonths <= 0 ||
    typeof startYearMonth !== 'string' ||
    !/^\d{4}\/\d{2}$/.test(startYearMonth)
  ) {
    return null;
  }
  return { principal: Math.round(principal), totalMonths, startYearMonth };
}

function parseMonthlyRecord(raw: unknown): MonthlyExpenseRecord | null {
  if (!isRecordObject(raw)) {
    return null;
  }
  const id = raw['id'];
  if (typeof id !== 'string' || !/^\d{4}\/(0[1-9]|1[0-2])$/.test(id)) {
    return null;
  }
  const [yearStr, monthStr] = id.split('/');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const rateRaw = raw['mortgageRate'];
  const mortgageRate =
    typeof rateRaw === 'number' && Number.isFinite(rateRaw) && rateRaw >= 0 && rateRaw <= 0.3
      ? rateRaw
      : null;
  const overrideRaw = raw['mortgageOverride'];
  const mortgageOverride =
    typeof overrideRaw === 'number' && Number.isFinite(overrideRaw) && overrideRaw >= 0
      ? Math.round(overrideRaw)
      : null;

  return {
    id,
    year,
    month,
    electricity: toNonNegativeInt(raw['electricity']),
    water: toNonNegativeInt(raw['water']),
    gas: toNonNegativeInt(raw['gas']),
    management: toNonNegativeInt(raw['management']),
    telecom: toNonNegativeInt(raw['telecom']),
    extra: toNonNegativeInt(raw['extra']),
    extraNote: typeof raw['extraNote'] === 'string' ? raw['extraNote'].trim() : '',
    mortgageRate,
    mortgageOverride,
  };
}

function parseAnnualExpense(raw: unknown): AnnualFixedExpense | null {
  if (!isRecordObject(raw)) {
    return null;
  }
  const id = raw['id'];
  const category = raw['category'];
  const name = raw['name'];
  const dueMonth = raw['dueMonth'];
  if (
    typeof id !== 'string' ||
    id.trim() === '' ||
    (category !== '稅' && category !== '保險' && category !== 'AI') ||
    typeof name !== 'string' ||
    name.trim() === '' ||
    typeof dueMonth !== 'number' ||
    !Number.isInteger(dueMonth) ||
    dueMonth < 1 ||
    dueMonth > 12
  ) {
    return null;
  }
  const validCategory: AnnualExpenseCategory = category;
  return {
    id: id.trim(),
    category: validCategory,
    name: name.trim(),
    annualAmount: toNonNegativeInt(raw['annualAmount']),
    dueMonth,
    note: typeof raw['note'] === 'string' ? raw['note'].trim() : '',
  };
}

/**
 * 嚴格驗證並解析 JSON 備份字串，失敗時回傳錯誤訊息
 */
export function parseBackupJson(
  jsonText: string,
):
  | { readonly ok: true; readonly data: BudgetPersistedState }
  | { readonly ok: false; readonly error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'JSON 語法解析失敗，請確認檔案格式正確。' };
  }

  if (!isRecordObject(parsed)) {
    return { ok: false, error: '備份檔結構不正確。' };
  }

  const mortgageConfig = parseMortgageConfig(parsed['mortgageConfig']);
  if (!mortgageConfig) {
    return { ok: false, error: '缺少有效之房貸設定（mortgageConfig）。' };
  }

  const monthlyRaw = parsed['monthlyRecords'];
  const annualRaw = parsed['annualFixedExpenses'];
  if (!Array.isArray(monthlyRaw) || !Array.isArray(annualRaw)) {
    return { ok: false, error: '備份檔缺少 monthlyRecords 或 annualFixedExpenses 陣列。' };
  }

  const monthlyRecords: MonthlyExpenseRecord[] = [];
  const seenIds = new Set<string>();
  for (const item of monthlyRaw) {
    const rec = parseMonthlyRecord(item);
    if (!rec) {
      return { ok: false, error: '部分月度紀錄格式不合法，已中止匯入。' };
    }
    if (!seenIds.has(rec.id)) {
      seenIds.add(rec.id);
      monthlyRecords.push(rec);
    }
  }
  monthlyRecords.sort((a, b) => a.id.localeCompare(b.id));

  const annualFixedExpenses: AnnualFixedExpense[] = [];
  for (const item of annualRaw) {
    const exp = parseAnnualExpense(item);
    if (!exp) {
      return { ok: false, error: '部分年度固定支出格式不合法，已中止匯入。' };
    }
    annualFixedExpenses.push(exp);
  }

  return {
    ok: true,
    data: {
      version: 1,
      updatedAt:
        typeof parsed['updatedAt'] === 'string' ? parsed['updatedAt'] : new Date().toISOString(),
      mortgageConfig,
      annualFixedExpenses,
      monthlyRecords,
    },
  };
}
