import type {
  AnnualExpenseCategory,
  AnnualFixedExpense,
  GoogleSheetSyncPayload,
  MonthlyExpenseRecord,
  MortgageConfig,
} from '@/types/budget';
import { calculateMonthlyMortgage } from '@/utils/mortgage';

const TOTAL_SHEET_NAME = '總表';
const ANNUAL_SHEET_NAME = '年度支出';

const VALID_ANNUAL_CATEGORIES: ReadonlySet<string> = new Set<AnnualExpenseCategory>([
  '稅',
  '保險',
  'AI',
]);

interface GvizCell {
  readonly v?: string | number | boolean | null;
  readonly f?: string | null;
}

interface GvizColumn {
  readonly label?: string;
}

interface GvizRow {
  readonly c?: readonly (GvizCell | null)[];
}

interface GvizResponse {
  readonly status?: string;
  readonly table?: {
    readonly cols?: readonly GvizColumn[];
    readonly rows?: readonly GvizRow[];
  };
  readonly errors?: readonly { readonly detailed_message?: string; readonly message?: string }[];
}

/**
 * 從 Google Sheets 網址擷取試算表 ID
 */
export function extractSpreadsheetId(sheetUrl: string): string | null {
  const match = /\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/.exec(sheetUrl);
  const id = match?.[1];
  return id && id.length > 0 ? id : null;
}

/**
 * 判斷連結是否為 Google Drive 上直接上傳之原生 .xlsx 檔案（帶有 rtpof=true）
 */
export function isDriveNativeExcelUrl(sheetUrl: string): boolean {
  return /[?&]rtpof=true(?:&|$)/i.test(sheetUrl);
}

/**
 * 組合 Google Visualization API CSV 匯出端點（明確指定 headers=1 避免表頭合併）
 */
export function buildGoogleSheetCsvUrl(
  spreadsheetId: string,
  sheetName: string,
  cacheBust?: number,
): string {
  const params = new URLSearchParams({
    tqx: 'out:csv',
    headers: '1',
    sheet: sheetName,
  });
  if (cacheBust !== undefined) {
    params.set('_', String(cacheBust));
  }
  return `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?${params.toString()}`;
}

/**
 * 組合 Google Visualization API JSONP 端點（透過 <script> 載入可完全繞過瀏覽器 CORS 限制）
 */
export function buildGoogleSheetJsonpUrl(
  spreadsheetId: string,
  sheetName: string,
  handlerName: string,
  cacheBust?: number,
): string {
  const params = new URLSearchParams({
    tqx: `out:json;responseHandler:${handlerName}`,
    headers: '1',
    sheet: sheetName,
  });
  if (cacheBust !== undefined) {
    params.set('_', String(cacheBust));
  }
  return `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?${params.toString()}`;
}

/**
 * 符合 RFC 4180 的純函式 CSV 解析器（支援 UTF-8 BOM、雙引號包裹含逗號欄位與換行）
 */
export function parseCsvRows(csvText: string): string[][] {
  const cleanText = csvText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i += 1) {
    const ch = cleanText[i];
    const next = cleanText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else if (ch !== undefined) {
        currentCell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentCell);
      currentCell = '';
    } else if (ch === '\r' && next === '\n') {
      currentRow.push(currentCell);
      rows.push(currentRow);
      currentRow = [];
      currentCell = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(currentCell);
      rows.push(currentRow);
      currentRow = [];
      currentCell = '';
    } else if (ch !== undefined) {
      currentCell += ch;
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell);
    rows.push(currentRow);
  }

  return rows;
}

/**
 * 將 Google Visualization JSON 回應轉換為標準二維字串陣列（首列為表頭）
 */
export function convertGvizTableToRows(payload: GvizResponse): string[][] {
  const cols = payload.table?.cols ?? [];
  const dataRows = payload.table?.rows ?? [];
  if (cols.length === 0) return [];

  const headerRow = cols.map((col) => (col.label ?? '').trim());
  const rows: string[][] = [];

  if (headerRow.some((label) => label !== '')) {
    rows.push(headerRow);
  }

  for (const row of dataRows) {
    const cells = row.c ?? [];
    const parsedRow = cells.map((cell) => {
      if (!cell) return '';
      if (typeof cell.f === 'string' && cell.f.trim() !== '') {
        return cell.f.trim();
      }
      if (cell.v === null || cell.v === undefined) {
        return '';
      }
      return String(cell.v).trim();
    });
    rows.push(parsedRow);
  }

  return rows;
}

/** 解析金額文字（如 "$1,488"、"$0"、"6315"）為非負整數 */
function parseAmountCell(raw: string | undefined): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/[$,\sNTnt元]/g, '');
  if (cleaned === '' || cleaned === '-') return 0;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.round(num);
}

/** 解析年月欄位（支援 YYYY/MM、YYYY-MM、YYYY年M月、gviz Date(YYYY,M,D)），不符格式回傳 null */
function parseYearMonthCell(
  raw: string | undefined,
): { readonly id: string; readonly year: number; readonly month: number } | null {
  if (!raw) return null;
  const trimmed = raw.trim();

  // Google Visualization JSON 日期格式：Date(2025,5,1)（月份為 0-indexed）
  const gvizDateMatch = /^Date\(\s*(\d{4})\s*,\s*(\d{1,2})\s*(?:,\s*\d{1,2})?\s*\)$/i.exec(trimmed);
  if (gvizDateMatch) {
    const year = Number(gvizDateMatch[1]);
    const month = Number(gvizDateMatch[2]) + 1;
    if (Number.isInteger(year) && Number.isInteger(month) && month >= 1 && month <= 12) {
      return {
        id: `${String(year).padStart(4, '0')}/${String(month).padStart(2, '0')}`,
        year,
        month,
      };
    }
  }

  // 中文格式：2025年6月 / 2025年06月
  const zhMatch = /^(\d{4})\s*年\s*(\d{1,2})\s*月/.exec(trimmed);
  if (zhMatch) {
    const year = Number(zhMatch[1]);
    const month = Number(zhMatch[2]);
    if (Number.isInteger(year) && Number.isInteger(month) && month >= 1 && month <= 12) {
      return {
        id: `${String(year).padStart(4, '0')}/${String(month).padStart(2, '0')}`,
        year,
        month,
      };
    }
  }

  const match = /^(\d{4})[/-](\d{1,2})(?:[/-]\d{1,2})?$/.exec(trimmed);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return null;
  }
  const id = `${String(year).padStart(4, '0')}/${String(month).padStart(2, '0')}`;
  return { id, year, month };
}

/** 解析年利率欄位（支援 "2.60%"、"2.725%" 或小數 "0.026"），空白或 0 視為 null */
function parseRateCell(raw: string | undefined): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed === '-') return null;

  if (trimmed.endsWith('%')) {
    const num = Number(trimmed.slice(0, -1).trim());
    if (!Number.isFinite(num) || num <= 0) return null;
    return Number((num / 100).toFixed(6));
  }

  const num = Number(trimmed);
  if (!Number.isFinite(num) || num <= 0) return null;
  const normalized = num > 1 ? num / 100 : num;
  return Number(normalized.toFixed(6));
}

/** 解析備註文字，過濾原試算表空參照所產生的 "0" */
function parseExtraNoteCell(raw: string | undefined): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed === '0') return '';
  return trimmed;
}

/** 解析繳費月份欄位（如 "5月"、"11月"、"6"） */
function parseDueMonthCell(raw: string | undefined): number {
  if (!raw) return 1;
  const match = /(\d{1,2})/.exec(raw.trim());
  const month = match ? Number(match[1]) : 1;
  if (!Number.isInteger(month) || month < 1 || month > 12) return 1;
  return month;
}

function normalizeAnnualCategory(raw: string | undefined): AnnualExpenseCategory {
  const trimmed = raw?.trim() ?? '';
  if (VALID_ANNUAL_CATEGORIES.has(trimmed)) {
    return trimmed as AnnualExpenseCategory;
  }
  return '稅';
}

function findHeaderIndex(headers: readonly string[], candidates: readonly string[]): number {
  for (const candidate of candidates) {
    const idx = headers.findIndex((h) => h.trim() === candidate);
    if (idx >= 0) return idx;
  }
  for (const candidate of candidates) {
    const idx = headers.findIndex((h) => h.trim().includes(candidate));
    if (idx >= 0) return idx;
  }
  return -1;
}

/**
 * 將二維列資料解析為系統標準月度開銷陣列
 */
export function parseMonthlyRecordsFromRows(
  rows: readonly (readonly string[])[],
  mortgageConfig: MortgageConfig,
): MonthlyExpenseRecord[] {
  if (rows.length < 2) return [];

  const headerRow = rows[0] ?? [];
  const colDate = findHeaderIndex(headerRow, ['年份/月份', '月份', '日期']);
  const colElectricity = findHeaderIndex(headerRow, ['電費']);
  const colWater = findHeaderIndex(headerRow, ['水費']);
  const colGas = findHeaderIndex(headerRow, ['瓦斯費']);
  const colManagement = findHeaderIndex(headerRow, ['管理費']);
  const colTelecom = findHeaderIndex(headerRow, ['電信費']);
  const colExtra = findHeaderIndex(headerRow, ['額外支出']);
  const colExtraNote = findHeaderIndex(headerRow, ['額外支出說明', '說明', '備註']);
  const colRate = findHeaderIndex(headerRow, ['年利率', '利率']);
  const colMortgage = findHeaderIndex(headerRow, ['房貸']);

  if (colDate < 0 || colElectricity < 0 || colManagement < 0) {
    return [];
  }

  const dedupMap = new Map<string, MonthlyExpenseRecord>();

  for (let i = 1; i < rows.length; i += 1) {
    const row = rows[i];
    if (!row) continue;

    const ym = parseYearMonthCell(row[colDate]);
    if (!ym) continue;

    const mortgageRate = colRate >= 0 ? parseRateCell(row[colRate]) : null;
    const sheetMortgage = colMortgage >= 0 ? parseAmountCell(row[colMortgage]) : 0;
    const formulaMortgage = calculateMonthlyMortgage(mortgageRate, mortgageConfig);

    const mortgageOverride =
      sheetMortgage > 0 && sheetMortgage !== formulaMortgage ? sheetMortgage : null;

    dedupMap.set(ym.id, {
      id: ym.id,
      year: ym.year,
      month: ym.month,
      electricity: parseAmountCell(row[colElectricity]),
      water: colWater >= 0 ? parseAmountCell(row[colWater]) : 0,
      gas: colGas >= 0 ? parseAmountCell(row[colGas]) : 0,
      management: parseAmountCell(row[colManagement]),
      telecom: colTelecom >= 0 ? parseAmountCell(row[colTelecom]) : 0,
      extra: colExtra >= 0 ? parseAmountCell(row[colExtra]) : 0,
      extraNote: colExtraNote >= 0 ? parseExtraNoteCell(row[colExtraNote]) : '',
      mortgageRate,
      mortgageOverride,
    });
  }

  return [...dedupMap.values()].sort((a, b) => a.id.localeCompare(b.id));
}

/**
 * 解析「總表」CSV 文字為系統標準月度開銷陣列
 */
export function parseMonthlyRecordsFromCsv(
  csvText: string,
  mortgageConfig: MortgageConfig,
): MonthlyExpenseRecord[] {
  return parseMonthlyRecordsFromRows(parseCsvRows(csvText), mortgageConfig);
}

/**
 * 將二維列資料解析為系統標準年度固定支出陣列
 */
function parseAnnualExpensesFromRows(rows: readonly (readonly string[])[]): AnnualFixedExpense[] {
  if (rows.length < 2) return [];

  const headerRow = rows[0] ?? [];
  const colCategory = findHeaderIndex(headerRow, ['類別']);
  const colName = findHeaderIndex(headerRow, ['項目', '名稱']);
  const colAmount = findHeaderIndex(headerRow, ['年繳金額', '金額']);
  const colDueMonth = findHeaderIndex(headerRow, ['繳費月份', '月份']);
  const colNote = findHeaderIndex(headerRow, ['備註', '說明']);

  if (colCategory < 0 || colName < 0 || colAmount < 0) {
    return [];
  }

  const items: AnnualFixedExpense[] = [];

  for (let i = 1; i < rows.length; i += 1) {
    const row = rows[i];
    if (!row) continue;

    const categoryRaw = row[colCategory]?.trim() ?? '';
    const name = row[colName]?.trim() ?? '';
    if (name === '' || name === '總計' || name === '合計') continue;
    if (categoryRaw === '' && !VALID_ANNUAL_CATEGORIES.has(categoryRaw)) continue;

    const indexNumber = items.length + 1;
    items.push({
      id: `annual-${String(indexNumber).padStart(2, '0')}`,
      category: normalizeAnnualCategory(categoryRaw),
      name,
      annualAmount: parseAmountCell(row[colAmount]),
      dueMonth: colDueMonth >= 0 ? parseDueMonthCell(row[colDueMonth]) : 1,
      note: colNote >= 0 ? parseExtraNoteCell(row[colNote]) : '',
    });
  }

  return items;
}

/**
 * 解析「年度支出」CSV 文字為系統標準年度固定支出陣列
 */
export function parseAnnualExpensesFromCsv(csvText: string): AnnualFixedExpense[] {
  return parseAnnualExpensesFromRows(parseCsvRows(csvText));
}

async function fetchCsvWithTimeout(url: string, timeoutMs: number): Promise<string> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetch(url, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`試算表回應異常（HTTP ${response.status}）`);
    }
    const text = await response.text();
    const trimmed = text.trimStart().toLowerCase();
    if (trimmed.startsWith('<!doctype html') || trimmed.startsWith('<html')) {
      throw new Error('試算表未開放公開檢視，無法讀取資料');
    }
    return text;
  } finally {
    globalThis.clearTimeout(timer);
  }
}

let jsonpSeq = 0;

/**
 * 透過 JSONP <script> 標籤讀取 Google Visualization JSON（完全繞過瀏覽器 CORS 限制）
 */
function fetchGvizRowsViaJsonp(
  spreadsheetId: string,
  sheetName: string,
  timeoutMs: number,
): Promise<string[][]> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('非瀏覽器環境無法使用 JSONP'));
  }

  return new Promise((resolve, reject) => {
    jsonpSeq += 1;
    const handlerName = `__zbGvizCb_${Date.now()}_${jsonpSeq}`;
    const script = document.createElement('script');
    let settled = false;

    const cleanup = (): void => {
      globalThis.clearTimeout(timer);
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
      Reflect.deleteProperty(window, handlerName);
    };

    const timer = globalThis.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error('試算表連線逾時'));
    }, timeoutMs);

    Reflect.set(window, handlerName, (payload: GvizResponse) => {
      if (settled) return;
      settled = true;
      cleanup();
      if (payload.status === 'error') {
        const detail = payload.errors?.[0]?.detailed_message ?? payload.errors?.[0]?.message;
        reject(new Error(detail ?? 'Google 試算表回傳錯誤'));
        return;
      }
      resolve(convertGvizTableToRows(payload));
    });

    script.async = true;
    script.src = buildGoogleSheetJsonpUrl(spreadsheetId, sheetName, handlerName, Date.now());
    script.onerror = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error('無法載入 Google 試算表資料（可能未公開檢視或為原生 .xlsx 格式）'));
    };

    document.head.appendChild(script);
  });
}

async function fetchSheetRowsWithFallback(
  spreadsheetId: string,
  sheetName: string,
  timeoutMs: number,
): Promise<string[][]> {
  const csvUrl = buildGoogleSheetCsvUrl(spreadsheetId, sheetName, Date.now());
  try {
    const csvText = await fetchCsvWithTimeout(csvUrl, timeoutMs);
    const rows = parseCsvRows(csvText);
    if (rows.length >= 2) {
      return rows;
    }
  } catch {
    // 若 fetch CSV 遇 CORS 阻擋或失敗，自動改走 JSONP 通道重試
  }

  return fetchGvizRowsViaJsonp(spreadsheetId, sheetName, timeoutMs);
}

/**
 * 從 Google Sheets 原始試算表同步資料：
 * - 「總表」為必要分頁（支援 fetch CSV + JSONP 防 CORS 雙通道）
 * - 「年度支出」為非阻塞可選分頁（不影響主帳本同步成功）
 */
export async function fetchBudgetFromGoogleSheets(
  sheetUrl: string,
  mortgageConfig: MortgageConfig,
  timeoutMs = 12000,
): Promise<GoogleSheetSyncPayload> {
  const spreadsheetId = extractSpreadsheetId(sheetUrl);
  if (!spreadsheetId) {
    throw new Error('無效的 Google Sheets 試算表網址');
  }

  const [totalResult, annualResult] = await Promise.allSettled([
    fetchSheetRowsWithFallback(spreadsheetId, TOTAL_SHEET_NAME, timeoutMs),
    fetchSheetRowsWithFallback(spreadsheetId, ANNUAL_SHEET_NAME, timeoutMs),
  ]);

  if (totalResult.status === 'rejected') {
    if (isDriveNativeExcelUrl(sheetUrl)) {
      throw new Error(
        '來源為 Google Drive 原生 .xlsx 檔（非 Google 試算表格式），請於 Google 試算表按「檔案 → 另存為 Google 試算表」並設為「知道連結的任何人均可檢視」',
      );
    }
    const reason = totalResult.reason instanceof Error ? totalResult.reason.message : '無法連線';
    throw new Error(reason);
  }

  const monthlyRecords = parseMonthlyRecordsFromRows(totalResult.value, mortgageConfig);
  if (monthlyRecords.length === 0) {
    throw new Error('無法從「總表」分頁解析出有效月度紀錄');
  }

  let annualFixedExpenses: AnnualFixedExpense[] | null = null;
  if (annualResult.status === 'fulfilled') {
    const parsedAnnual = parseAnnualExpensesFromRows(annualResult.value);
    if (parsedAnnual.length > 0) {
      annualFixedExpenses = parsedAnnual;
    }
  }

  return {
    monthlyRecords,
    annualFixedExpenses,
    syncedAt: new Date().toISOString(),
  };
}
