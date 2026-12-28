import type {
  BudgetFilterState,
  ComputedMonthlyRecord,
  ExpenseCategoryKey,
  LedgerSortOption,
  MonthlyExpenseRecord,
  MortgageConfig,
} from '@/types/budget';
import { ALL_CATEGORY_KEYS, computeMonthlyRecord } from './mortgage';

/** 預設帳本篩選條件（預設聚焦已入帳開銷月份，避免被 340 期未來空資料稀釋） */
export function createDefaultFilterState(): BudgetFilterState {
  return {
    query: '',
    year: 'active',
    fromMonth: '',
    toMonth: '',
    categories: [...ALL_CATEGORY_KEYS],
    minAmount: null,
    maxAmount: null,
    onlyActive: false,
    sortBy: 'date-desc',
  };
}

/**
 * 檢核是否為有效之支出項目鍵名
 */
export function isExpenseCategoryKey(value: string): value is ExpenseCategoryKey {
  return ALL_CATEGORY_KEYS.includes(value as ExpenseCategoryKey);
}

/**
 * 檢核是否為有效之排序鍵值
 */
export function isLedgerSortOption(value: string): value is LedgerSortOption {
  return (
    value === 'date-asc' ||
    value === 'date-desc' ||
    value === 'living-desc' ||
    value === 'living-asc' ||
    value === 'grand-desc' ||
    value === 'grand-asc'
  );
}

/**
 * 取得某紀錄在單一指定項目下之金額
 */
export function getCategoryAmount(
  record: ComputedMonthlyRecord,
  category: ExpenseCategoryKey,
): number {
  if (category === 'mortgage') {
    return record.mortgageAmount;
  }
  return record[category];
}

/**
 * 純函式篩選與排序引擎（不修改輸入陣列）
 */
export function filterAndSortMonthlyRecords(
  records: readonly MonthlyExpenseRecord[],
  config: MortgageConfig,
  filter: BudgetFilterState,
): readonly ComputedMonthlyRecord[] {
  const activeCategories = filter.categories.length > 0 ? filter.categories : ALL_CATEGORY_KEYS;
  const trimmedQuery = filter.query.trim().toLowerCase();

  const computed = records.map((record) => computeMonthlyRecord(record, config, activeCategories));

  const filtered = computed.filter((record) => {
    // 1. 年度快捷篩選
    if (filter.year === 'active') {
      if (!record.hasLivingExpense) {
        return false;
      }
    } else if (filter.year !== 'all') {
      const targetYear = Number(filter.year);
      if (!Number.isNaN(targetYear) && record.year !== targetYear) {
        return false;
      }
    }

    // 2. 僅顯示有生活開銷月份
    if (filter.onlyActive && !record.hasLivingExpense) {
      return false;
    }

    // 3. 日期起訖範圍（YYYY/MM 字串字典序即時間序）
    if (filter.fromMonth !== '' && record.id < filter.fromMonth) {
      return false;
    }
    if (filter.toMonth !== '' && record.id > filter.toMonth) {
      return false;
    }

    // 4. 若有明確縮小支出項目（非全選），則僅保留「所選項目至少有一項 > 0」或使用者查看全部期數
    if (activeCategories.length < ALL_CATEGORY_KEYS.length) {
      const hasAnySelectedCategory = activeCategories.some(
        (key) => getCategoryAmount(record, key) > 0,
      );
      if (!hasAnySelectedCategory) {
        return false;
      }
    }

    // 5. 金額區間過濾（對所選項目小計進行比對）
    if (filter.minAmount !== null && record.selectedTotal < filter.minAmount) {
      return false;
    }
    if (filter.maxAmount !== null && record.selectedTotal > filter.maxAmount) {
      return false;
    }

    // 6. 關鍵字模糊搜尋（支援月份 YYYY/MM、額外支出說明、以及有金額之項目名稱）
    if (trimmedQuery !== '') {
      const haystack =
        `${record.id} ${record.year}年${record.month}月 ${record.extraNote}`.toLowerCase();
      if (!haystack.includes(trimmedQuery)) {
        return false;
      }
    }

    return true;
  });

  // 7. 不可變排序
  return [...filtered].sort((a, b) => {
    switch (filter.sortBy) {
      case 'date-asc':
        return a.id.localeCompare(b.id);
      case 'date-desc':
        return b.id.localeCompare(a.id);
      case 'living-desc':
        return b.livingTotal - a.livingTotal || b.id.localeCompare(a.id);
      case 'living-asc':
        return a.livingTotal - b.livingTotal || a.id.localeCompare(b.id);
      case 'grand-desc':
        return b.grandTotal - a.grandTotal || b.id.localeCompare(a.id);
      case 'grand-asc':
        return a.grandTotal - b.grandTotal || a.id.localeCompare(b.id);
    }
  });
}
