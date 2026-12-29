import type {
  ComputedMonthlyRecord,
  ExpenseCategoryKey,
  ExpenseCategoryMeta,
  LivingCategoryKey,
  MonthlyExpenseRecord,
  MortgageAmortizationSummary,
  MortgageConfig,
  MortgageSensitivityRow,
} from '@/types/budget';

/** 六大生活支出項目鍵名清單 */
export const LIVING_CATEGORY_KEYS: readonly LivingCategoryKey[] = [
  'electricity',
  'water',
  'gas',
  'management',
  'telecom',
  'extra',
] as const;

/** 全部七大支出項目中繼資料（含房貸） */
export const EXPENSE_CATEGORIES: readonly ExpenseCategoryMeta[] = [
  {
    key: 'electricity',
    label: '電費',
    shortLabel: '電費',
    colorVar: 'var(--color-cat-electricity)',
    hexFallback: '#d98a1c',
    billingCycleNote: '偶數月雙月帳單',
  },
  {
    key: 'water',
    label: '水費',
    shortLabel: '水費',
    colorVar: 'var(--color-cat-water)',
    hexFallback: '#2680a6',
    billingCycleNote: '奇數月雙月帳單',
  },
  {
    key: 'gas',
    label: '瓦斯費',
    shortLabel: '瓦斯',
    colorVar: 'var(--color-cat-gas)',
    hexFallback: '#c85a32',
    billingCycleNote: '奇數月雙月帳單',
  },
  {
    key: 'management',
    label: '管理費',
    shortLabel: '管理',
    colorVar: 'var(--color-cat-management)',
    hexFallback: '#2b6e57',
    billingCycleNote: '固定月繳或一次年繳',
  },
  {
    key: 'telecom',
    label: '電信費',
    shortLabel: '電信',
    colorVar: 'var(--color-cat-telecom)',
    hexFallback: '#5b5ea6',
    billingCycleNote: '光世代寬頻月費',
  },
  {
    key: 'extra',
    label: '額外支出',
    shortLabel: '額外',
    colorVar: 'var(--color-cat-extra)',
    hexFallback: '#9e4770',
    billingCycleNote: '稅費、保險、修繕等',
  },
  {
    key: 'mortgage',
    label: '房貸',
    shortLabel: '房貸',
    colorVar: 'var(--color-cat-mortgage)',
    hexFallback: '#3d4f5c',
    billingCycleNote: '30 年（360 期）本息平均攤還',
  },
] as const;

export const ALL_CATEGORY_KEYS: readonly ExpenseCategoryKey[] = EXPENSE_CATEGORIES.map(
  (category) => category.key,
);

/**
 * 計算兩組 YYYY/MM 之間的月份序號差（相同月份回傳 0）
 */
function monthDiff(startYearMonth: string, targetYearMonth: string): number {
  const [startYearStr, startMonthStr] = startYearMonth.split('/');
  const [targetYearStr, targetMonthStr] = targetYearMonth.split('/');
  const startYear = Number(startYearStr);
  const startMonth = Number(startMonthStr);
  const targetYear = Number(targetYearStr);
  const targetMonth = Number(targetMonthStr);
  if (
    Number.isNaN(startYear) ||
    Number.isNaN(startMonth) ||
    Number.isNaN(targetYear) ||
    Number.isNaN(targetMonth)
  ) {
    return -1;
  }
  return (targetYear - startYear) * 12 + (targetMonth - startMonth);
}

/**
 * 計算該月份對應之房貸期數（1..totalMonths）；若超出還款期間回傳 null
 */
export function getMortgagePeriodIndex(yearMonth: string, config: MortgageConfig): number | null {
  const diff = monthDiff(config.startYearMonth, yearMonth);
  if (diff < 0 || diff >= config.totalMonths) {
    return null;
  }
  return diff + 1;
}

/**
 * 與 Excel =ROUNDUP(PMT(annualRate/12, totalMonths, -principal), 0) 等價之純函式
 * - annualRate 為小數（如 0.026 代表 2.600%）
 * - annualRate 為 null 或 <= 0 時退化為純本金平均攤還無條件進位（例如 6,250,000 / 360 -> 17,362）
 */
export function calculateMonthlyMortgage(
  annualRate: number | null,
  config: MortgageConfig,
): number {
  if (config.principal <= 0 || config.totalMonths <= 0) {
    return 0;
  }
  if (annualRate === null || annualRate <= 0) {
    return Math.ceil(config.principal / config.totalMonths);
  }
  const monthlyRate = annualRate / 12;
  const factor = Math.pow(1 + monthlyRate, config.totalMonths);
  const rawPayment = (config.principal * (monthlyRate * factor)) / (factor - 1);
  // 避免極微小浮點誤差（例如 1e-12）造成不當進位
  return Math.ceil(rawPayment - 1e-9);
}

/**
 * 將原始月度紀錄轉換為含衍生金額與所選項目小計的完整紀錄
 */
export function computeMonthlyRecord(
  record: MonthlyExpenseRecord,
  config: MortgageConfig,
  selectedCategories: readonly ExpenseCategoryKey[] = ALL_CATEGORY_KEYS,
): ComputedMonthlyRecord {
  const livingTotal =
    record.electricity +
    record.water +
    record.gas +
    record.management +
    record.telecom +
    record.extra;

  const periodIndex = getMortgagePeriodIndex(record.id, config);
  const mortgageAmount =
    record.mortgageOverride !== null
      ? Math.max(0, Math.round(record.mortgageOverride))
      : periodIndex !== null
        ? calculateMonthlyMortgage(record.mortgageRate, config)
        : 0;

  // 嚴格修正原 Excel =SUM(H:K) 誤把年利率小數計入總計之瑕疵
  const grandTotal = livingTotal + mortgageAmount;
  const hasLivingExpense = livingTotal > 0;

  let selectedTotal = 0;
  for (const key of selectedCategories) {
    if (key === 'mortgage') {
      selectedTotal += mortgageAmount;
    } else {
      selectedTotal += record[key];
    }
  }

  return {
    ...record,
    livingTotal,
    mortgageAmount,
    grandTotal,
    hasLivingExpense,
    periodIndex,
    selectedTotal,
  };
}

const DEFAULT_SENSITIVITY_RATES: readonly number[] = [
  0.02475, 0.026, 0.0264, 0.02725, 0.0285, 0.02975,
];

/**
 * 產生房貸利率敏感度試算表（預設級距：2.475%、2.600%、2.640%、2.725%、2.850%、2.975%）
 */
export function buildMortgageSensitivityTable(
  baseRate: number,
  config: MortgageConfig,
  presetRates: readonly number[] = DEFAULT_SENSITIVITY_RATES,
): readonly MortgageSensitivityRow[] {
  const normalizedBase = Math.max(0, Number(baseRate.toFixed(6)));
  const baseMonthly = calculateMonthlyMortgage(normalizedBase, config);

  const uniqueRates = Array.from(
    new Set([...presetRates.map((rate) => Math.max(0, Number(rate.toFixed(6)))), normalizedBase]),
  ).sort((a, b) => a - b);

  return uniqueRates.map((rate) => {
    const monthlyPayment = calculateMonthlyMortgage(rate, config);
    const totalPayment = monthlyPayment * config.totalMonths;
    const totalInterest = Math.max(0, totalPayment - config.principal);
    return {
      rate,
      monthlyPayment,
      totalPayment,
      totalInterest,
      diffFromBaseMonthly: monthlyPayment - baseMonthly,
    };
  });
}

/**
 * 依本息平均攤還逐期試算 30 年房貸總額、已繳金額與剩餘金額（拆分為本金與利息）：
 * - 已填寫利率期數採當期利率；尚未填寫利率之未來期數採 fallbackRate（最新已知利率）推估長期利息
 * - 確保 paidPrincipal + remainingPrincipal 精準等於貸款總本金
 */
export function computeMortgageAmortizationSummary(
  records: readonly ComputedMonthlyRecord[],
  config: MortgageConfig,
  fallbackRate: number,
): MortgageAmortizationSummary {
  const inTermRecords = [...records]
    .filter((rec) => rec.periodIndex !== null)
    .sort((a, b) => a.id.localeCompare(b.id));

  const totalPeriods = config.totalMonths;
  const totalPrincipal = Math.max(0, Math.round(config.principal));
  let paidPeriods = 0;
  let paidPrincipal = 0;
  let paidInterest = 0;
  let remainingPrincipalAcc = 0;
  let remainingInterestAcc = 0;
  let balance = totalPrincipal;

  const periodCount = Math.max(totalPeriods, inTermRecords.length);

  for (let i = 0; i < periodCount; i += 1) {
    const rec = inTermRecords[i];
    const isLastPeriod = i === periodCount - 1;
    const isPaid = rec ? rec.hasLivingExpense : false;

    const effectiveRate =
      rec && rec.mortgageRate !== null && rec.mortgageRate > 0 ? rec.mortgageRate : fallbackRate;

    const monthlyPayment =
      rec && (rec.mortgageOverride !== null || (rec.mortgageRate !== null && rec.mortgageRate > 0))
        ? rec.mortgageAmount
        : calculateMonthlyMortgage(effectiveRate, config);

    const interest =
      balance > 0 && effectiveRate > 0 ? Math.round(balance * (effectiveRate / 12)) : 0;
    const principalPart = isLastPeriod
      ? balance
      : Math.min(balance, Math.max(0, monthlyPayment - interest));

    balance = Math.max(0, balance - principalPart);

    if (isPaid) {
      paidPeriods += 1;
      paidPrincipal += principalPart;
      paidInterest += interest;
    } else {
      remainingPrincipalAcc += principalPart;
      remainingInterestAcc += interest;
    }
  }

  const paidAmount = paidPrincipal + paidInterest;
  const remainingAmount = remainingPrincipalAcc + remainingInterestAcc;
  const totalInterest = paidInterest + remainingInterestAcc;
  const totalAmount = totalPrincipal + totalInterest;
  const remainingPeriods = Math.max(0, totalPeriods - paidPeriods);

  const periodProgressPercent =
    totalPeriods > 0 ? Math.min(100, Math.round((paidPeriods / totalPeriods) * 1000) / 10) : 0;
  const principalProgressPercent =
    totalPrincipal > 0
      ? Math.min(100, Math.round((paidPrincipal / totalPrincipal) * 1000) / 10)
      : 0;

  return {
    totalPeriods,
    paidPeriods,
    remainingPeriods,
    totalPrincipal,
    totalInterest,
    totalAmount,
    paidPrincipal,
    paidInterest,
    paidAmount,
    remainingPrincipal: remainingPrincipalAcc,
    remainingInterest: remainingInterestAcc,
    remainingAmount,
    principalProgressPercent,
    periodProgressPercent,
  };
}
