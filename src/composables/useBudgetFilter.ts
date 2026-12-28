import { computed, reactive, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type {
  BudgetFilterState,
  ExpenseCategoryKey,
  LedgerSortOption,
  MonthlyExpenseRecord,
  MortgageConfig,
} from '@/types/budget';
import {
  createDefaultFilterState,
  filterAndSortMonthlyRecords,
  isExpenseCategoryKey,
  isLedgerSortOption,
} from '@/utils/budgetFilter';
import { ALL_CATEGORY_KEYS } from '@/utils/mortgage';
import { computeSummaryMetrics } from '@/utils/budgetStats';

function getSingleQuery(value: unknown): string {
  if (typeof value === 'string') {
    return value;
  }
  if (Array.isArray(value) && typeof value[0] === 'string') {
    return value[0];
  }
  return '';
}

function parseOptionalNumber(raw: string): number | null {
  if (raw.trim() === '') {
    return null;
  }
  const num = Number(raw);
  return Number.isFinite(num) && num >= 0 ? Math.round(num) : null;
}

/**
 * 帳本篩選狀態與 vue-router Hash URL Query 雙向同步 Composable
 */
export function useBudgetFilter(
  recordsGetter: () => readonly MonthlyExpenseRecord[],
  configGetter: () => MortgageConfig,
) {
  const route = useRoute();
  const router = useRouter();
  const defaults = createDefaultFilterState();

  function parseFromQuery(): BudgetFilterState {
    const q = route.query;
    const queryText = getSingleQuery(q['q']);
    const year = getSingleQuery(q['year']) || defaults.year;
    const fromMonth = getSingleQuery(q['from']);
    const toMonth = getSingleQuery(q['to']);
    const catRaw = getSingleQuery(q['cats']);
    const parsedCats =
      catRaw !== ''
        ? catRaw
            .split(',')
            .map((s) => s.trim())
            .filter(isExpenseCategoryKey)
        : [...ALL_CATEGORY_KEYS];
    const categories: ExpenseCategoryKey[] =
      parsedCats.length > 0 ? parsedCats : [...ALL_CATEGORY_KEYS];
    const minAmount = parseOptionalNumber(getSingleQuery(q['min']));
    const maxAmount = parseOptionalNumber(getSingleQuery(q['max']));
    const onlyActive = getSingleQuery(q['active']) === '1';
    const sortRaw = getSingleQuery(q['sort']);
    const sortBy: LedgerSortOption = isLedgerSortOption(sortRaw) ? sortRaw : defaults.sortBy;

    return {
      query: queryText,
      year,
      fromMonth,
      toMonth,
      categories,
      minAmount,
      maxAmount,
      onlyActive,
      sortBy,
    };
  }

  const filter = reactive<BudgetFilterState>(parseFromQuery());

  function buildQueryObject(state: BudgetFilterState): Record<string, string> {
    const query: Record<string, string> = {};
    if (state.query.trim() !== '') {
      query['q'] = state.query.trim();
    }
    if (state.year !== defaults.year) {
      query['year'] = state.year;
    }
    if (state.fromMonth !== '') {
      query['from'] = state.fromMonth;
    }
    if (state.toMonth !== '') {
      query['to'] = state.toMonth;
    }
    if (state.categories.length > 0 && state.categories.length < ALL_CATEGORY_KEYS.length) {
      query['cats'] = state.categories.join(',');
    }
    if (state.minAmount !== null) {
      query['min'] = String(state.minAmount);
    }
    if (state.maxAmount !== null) {
      query['max'] = String(state.maxAmount);
    }
    if (state.onlyActive) {
      query['active'] = '1';
    }
    if (state.sortBy !== defaults.sortBy) {
      query['sort'] = state.sortBy;
    }
    return query;
  }

  watch(
    () => ({
      query: filter.query,
      year: filter.year,
      fromMonth: filter.fromMonth,
      toMonth: filter.toMonth,
      categories: [...filter.categories],
      minAmount: filter.minAmount,
      maxAmount: filter.maxAmount,
      onlyActive: filter.onlyActive,
      sortBy: filter.sortBy,
    }),
    (nextState) => {
      const nextQuery = buildQueryObject(nextState);
      const currentSerialized = JSON.stringify(route.query);
      const nextSerialized = JSON.stringify(nextQuery);
      if (currentSerialized !== nextSerialized) {
        void router.replace({ query: nextQuery });
      }
    },
    { deep: true },
  );

  const filteredRecords = computed(() =>
    filterAndSortMonthlyRecords(recordsGetter(), configGetter(), filter),
  );

  const summaryMetrics = computed(() => computeSummaryMetrics(filteredRecords.value));

  const activeFilterCount = computed(() => {
    let count = 0;
    if (filter.query.trim() !== '') count += 1;
    if (filter.year !== defaults.year) count += 1;
    if (filter.fromMonth !== '' || filter.toMonth !== '') count += 1;
    if (filter.categories.length < ALL_CATEGORY_KEYS.length) count += 1;
    if (filter.minAmount !== null || filter.maxAmount !== null) count += 1;
    if (filter.onlyActive) count += 1;
    return count;
  });

  function toggleCategory(key: ExpenseCategoryKey): void {
    const exists = filter.categories.includes(key);
    if (exists) {
      if (filter.categories.length === 1) {
        return; // 至少保留一個項目避免全空
      }
      filter.categories = filter.categories.filter((c) => c !== key);
    } else {
      filter.categories = [...filter.categories, key];
    }
  }

  function selectAllCategories(): void {
    filter.categories = [...ALL_CATEGORY_KEYS];
  }

  function selectLivingOnlyCategories(): void {
    filter.categories = ALL_CATEGORY_KEYS.filter((c) => c !== 'mortgage');
  }

  function resetFilters(): void {
    const fresh = createDefaultFilterState();
    filter.query = fresh.query;
    filter.year = fresh.year;
    filter.fromMonth = fresh.fromMonth;
    filter.toMonth = fresh.toMonth;
    filter.categories = [...fresh.categories];
    filter.minAmount = fresh.minAmount;
    filter.maxAmount = fresh.maxAmount;
    filter.onlyActive = fresh.onlyActive;
    filter.sortBy = fresh.sortBy;
  }

  return {
    filter,
    filteredRecords,
    summaryMetrics,
    activeFilterCount,
    toggleCategory,
    selectAllCategories,
    selectLivingOnlyCategories,
    resetFilters,
  };
}
