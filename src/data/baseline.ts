import rawBaseline from './baselineData.json';
import type {
  AnnualExpenseCategory,
  AnnualFixedExpense,
  BudgetBaselineDataset,
  MonthlyExpenseRecord,
} from '@/types/budget';

const VALID_ANNUAL_CATEGORIES: ReadonlySet<string> = new Set<AnnualExpenseCategory>([
  '稅',
  '保險',
  'AI',
]);

function normalizeAnnualCategory(value: string): AnnualExpenseCategory {
  if (VALID_ANNUAL_CATEGORIES.has(value)) {
    return value as AnnualExpenseCategory;
  }
  return '稅';
}

const normalizedAnnualItems: readonly AnnualFixedExpense[] = rawBaseline.annualFixedExpenses.map(
  (item) => ({
    id: item.id,
    category: normalizeAnnualCategory(item.category),
    name: item.name,
    annualAmount: item.annualAmount,
    dueMonth: item.dueMonth,
    note: item.note,
  }),
);

const normalizedMonthlyRecords: readonly MonthlyExpenseRecord[] = rawBaseline.monthlyRecords.map(
  (record) => ({
    id: record.id,
    year: record.year,
    month: record.month,
    electricity: record.electricity,
    water: record.water,
    gas: record.gas,
    management: record.management,
    telecom: record.telecom,
    extra: record.extra,
    extraNote: record.extraNote,
    mortgageRate: record.mortgageRate,
    mortgageOverride: record.mortgageOverride,
  }),
);

/**
 * 自 收支.xlsx 萃取之唯讀基準資料集（不含「月度收支」分頁）
 */
export const BUDGET_BASELINE: BudgetBaselineDataset = Object.freeze({
  sourceSheetUrl: rawBaseline.sourceSheetUrl,
  snapshotDate: rawBaseline.snapshotDate,
  mortgageConfig: Object.freeze({ ...rawBaseline.mortgageConfig }),
  annualFixedExpenses: Object.freeze(normalizedAnnualItems),
  monthlyRecords: Object.freeze(normalizedMonthlyRecords),
});
