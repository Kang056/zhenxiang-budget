import type {
  AnnualFixedExpense,
  BudgetSummaryMetrics,
  CategoryShareItem,
  ComputedMonthlyRecord,
  ExpenseCategoryKey,
  MonthlyDueBucket,
  YearlySummaryRow,
} from '@/types/budget';
import { EXPENSE_CATEGORIES, LIVING_CATEGORY_KEYS } from './mortgage';

/**
 * 計算篩選結果之完整 KPI 統計摘要
 */
export function computeSummaryMetrics(
  records: readonly ComputedMonthlyRecord[],
): BudgetSummaryMetrics {
  const categoryTotals: Record<ExpenseCategoryKey, number> = {
    electricity: 0,
    water: 0,
    gas: 0,
    management: 0,
    telecom: 0,
    extra: 0,
    mortgage: 0,
  };

  let totalLiving = 0;
  let totalMortgage = 0;
  let totalGrand = 0;
  let totalSelected = 0;
  let activeMonthCount = 0;
  let peakLivingRecord: ComputedMonthlyRecord | null = null;

  for (const record of records) {
    categoryTotals.electricity += record.electricity;
    categoryTotals.water += record.water;
    categoryTotals.gas += record.gas;
    categoryTotals.management += record.management;
    categoryTotals.telecom += record.telecom;
    categoryTotals.extra += record.extra;
    categoryTotals.mortgage += record.mortgageAmount;

    totalLiving += record.livingTotal;
    totalMortgage += record.mortgageAmount;
    totalGrand += record.grandTotal;
    totalSelected += record.selectedTotal;

    if (record.hasLivingExpense) {
      activeMonthCount += 1;
      if (peakLivingRecord === null || record.livingTotal > peakLivingRecord.livingTotal) {
        peakLivingRecord = record;
      }
    }
  }

  const recordCount = records.length;
  const averageLivingPerActiveMonth =
    activeMonthCount > 0 ? Math.round(totalLiving / activeMonthCount) : 0;
  const averageGrandPerMonth = recordCount > 0 ? Math.round(totalGrand / recordCount) : 0;

  return {
    recordCount,
    activeMonthCount,
    totalLiving,
    totalMortgage,
    totalGrand,
    totalSelected,
    averageLivingPerActiveMonth,
    averageGrandPerMonth,
    peakLivingRecord,
    categoryTotals,
  };
}

/**
 * 計算支出項目結構佔比（可選擇是否包含房貸）
 */
export function computeCategoryShares(
  records: readonly ComputedMonthlyRecord[],
  includeMortgage: boolean,
  allowedCategories?: readonly ExpenseCategoryKey[],
): readonly CategoryShareItem[] {
  const metrics = computeSummaryMetrics(records);
  const targetMeta = EXPENSE_CATEGORIES.filter((cat) => {
    if (!includeMortgage && cat.key === 'mortgage') {
      return false;
    }
    if (allowedCategories && allowedCategories.length > 0) {
      return allowedCategories.includes(cat.key);
    }
    return true;
  });

  const total = targetMeta.reduce((acc, cat) => acc + metrics.categoryTotals[cat.key], 0);

  return targetMeta
    .map((cat) => {
      const amount = metrics.categoryTotals[cat.key];
      return {
        key: cat.key,
        label: cat.label,
        colorVar: cat.colorVar,
        amount,
        percentage: total > 0 ? amount / total : 0,
      };
    })
    .sort((a, b) => b.amount - a.amount);
}

/**
 * 依年份彙總歷年總表（對應原試算表「歷年總表」分頁）
 */
export function buildYearlySummaryRows(
  records: readonly ComputedMonthlyRecord[],
): readonly YearlySummaryRow[] {
  const map = new Map<number, YearlySummaryRow>();

  for (const record of records) {
    const existing = map.get(record.year);
    if (!existing) {
      map.set(record.year, {
        year: record.year,
        monthCount: 1,
        activeMonthCount: record.hasLivingExpense ? 1 : 0,
        electricity: record.electricity,
        water: record.water,
        gas: record.gas,
        management: record.management,
        telecom: record.telecom,
        extra: record.extra,
        livingTotal: record.livingTotal,
        mortgageTotal: record.mortgageAmount,
        grandTotal: record.grandTotal,
      });
    } else {
      map.set(record.year, {
        year: existing.year,
        monthCount: existing.monthCount + 1,
        activeMonthCount: existing.activeMonthCount + (record.hasLivingExpense ? 1 : 0),
        electricity: existing.electricity + record.electricity,
        water: existing.water + record.water,
        gas: existing.gas + record.gas,
        management: existing.management + record.management,
        telecom: existing.telecom + record.telecom,
        extra: existing.extra + record.extra,
        livingTotal: existing.livingTotal + record.livingTotal,
        mortgageTotal: existing.mortgageTotal + record.mortgageAmount,
        grandTotal: existing.grandTotal + record.grandTotal,
      });
    }
  }

  return [...map.values()].sort((a, b) => a.year - b.year);
}

/**
 * 計算年度固定支出 12 個月繳費行事曆分布（對應「年度支出」分頁）
 */
export function buildAnnualDueCalendar(
  items: readonly AnnualFixedExpense[],
): readonly MonthlyDueBucket[] {
  const buckets: MonthlyDueBucket[] = [];
  for (let month = 1; month <= 12; month += 1) {
    const matched = items.filter((item) => item.dueMonth === month);
    const totalAmount = matched.reduce((sum, item) => sum + item.annualAmount, 0);
    buckets.push({
      month,
      totalAmount,
      items: matched,
    });
  }
  return buckets;
}

/**
 * 計算年度固定支出總年繳與月平均攤提（精確對齊原試算表 E12 = SUM(C2:C11)/12）
 */
export function computeAnnualFixedTotals(items: readonly AnnualFixedExpense[]): {
  readonly totalAnnual: number;
  readonly monthlyAverage: number;
} {
  const totalAnnual = items.reduce((sum, item) => sum + item.annualAmount, 0);
  const monthlyAverage = Math.round(totalAnnual / 12);
  return { totalAnnual, monthlyAverage };
}

/**
 * 取得六大生活支出中金額最高之項目（若全為 0 回傳 null）
 */
export function findTopLivingCategory(
  metrics: BudgetSummaryMetrics,
): { readonly key: ExpenseCategoryKey; readonly label: string; readonly amount: number } | null {
  let topKey: ExpenseCategoryKey | null = null;
  let topAmount = 0;
  for (const key of LIVING_CATEGORY_KEYS) {
    const val = metrics.categoryTotals[key];
    if (val > topAmount) {
      topAmount = val;
      topKey = key;
    }
  }
  if (topKey === null) {
    return null;
  }
  const meta = EXPENSE_CATEGORIES.find((cat) => cat.key === topKey);
  return {
    key: topKey,
    label: meta ? meta.label : topKey,
    amount: topAmount,
  };
}
