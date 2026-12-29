import { computed, ref } from 'vue';
import { BUDGET_BASELINE } from '@/data/baseline';
import type {
  AnnualFixedExpense,
  BudgetPersistedState,
  MonthlyExpenseRecord,
  MortgageConfig,
  SheetSyncState,
} from '@/types/budget';
import { computeMonthlyRecord } from '@/utils/mortgage';
import { parseBackupJson } from '@/utils/exporters';
import { fetchBudgetFromGoogleSheets } from '@/utils/googleSheets';

const STORAGE_KEY = 'zhenxiang-budget-v1';
const SHEET_CACHE_KEY = 'zhenxiang-budget-sheet-cache-v1';

function cloneBaselineRecords(): MonthlyExpenseRecord[] {
  return BUDGET_BASELINE.monthlyRecords.map((item) => ({ ...item }));
}

function cloneBaselineAnnual(): AnnualFixedExpense[] {
  return BUDGET_BASELINE.annualFixedExpenses.map((item) => ({ ...item }));
}

function cloneBaselineMortgage(): MortgageConfig {
  return { ...BUDGET_BASELINE.mortgageConfig };
}

function loadInitialState(): {
  monthlyRecords: MonthlyExpenseRecord[];
  annualFixedExpenses: AnnualFixedExpense[];
  mortgageConfig: MortgageConfig;
  updatedAt: string;
  isCustomized: boolean;
  source: SheetSyncState['source'];
} {
  if (typeof window === 'undefined') {
    return {
      monthlyRecords: cloneBaselineRecords(),
      annualFixedExpenses: cloneBaselineAnnual(),
      mortgageConfig: cloneBaselineMortgage(),
      updatedAt: BUDGET_BASELINE.snapshotDate,
      isCustomized: false,
      source: 'baseline',
    };
  }

  try {
    const rawCustom = window.localStorage.getItem(STORAGE_KEY);
    if (rawCustom) {
      const parsed = parseBackupJson(rawCustom);
      if (parsed.ok) {
        return {
          monthlyRecords: [...parsed.data.monthlyRecords],
          annualFixedExpenses: [...parsed.data.annualFixedExpenses],
          mortgageConfig: { ...parsed.data.mortgageConfig },
          updatedAt: parsed.data.updatedAt,
          isCustomized: true,
          source: 'local',
        };
      }
    }

    const rawSheetCache = window.localStorage.getItem(SHEET_CACHE_KEY);
    if (rawSheetCache) {
      const parsed = parseBackupJson(rawSheetCache);
      if (parsed.ok) {
        return {
          monthlyRecords: [...parsed.data.monthlyRecords],
          annualFixedExpenses: [...parsed.data.annualFixedExpenses],
          mortgageConfig: { ...parsed.data.mortgageConfig },
          updatedAt: parsed.data.updatedAt,
          isCustomized: false,
          source: 'sheet',
        };
      }
    }
  } catch {
    // 忽略本機儲存讀取例外並降級至內建基準資料
  }

  return {
    monthlyRecords: cloneBaselineRecords(),
    annualFixedExpenses: cloneBaselineAnnual(),
    mortgageConfig: cloneBaselineMortgage(),
    updatedAt: BUDGET_BASELINE.snapshotDate,
    isCustomized: false,
    source: 'baseline',
  };
}

const initial = loadInitialState();

const monthlyRecordsRef = ref<MonthlyExpenseRecord[]>(initial.monthlyRecords);
const annualExpensesRef = ref<AnnualFixedExpense[]>(initial.annualFixedExpenses);
const mortgageConfigRef = ref<MortgageConfig>(initial.mortgageConfig);
const updatedAtRef = ref<string>(initial.updatedAt);
const isCustomizedRef = ref<boolean>(initial.isCustomized);
const syncStateRef = ref<SheetSyncState>({
  status: 'idle',
  lastSyncedAt: initial.source === 'sheet' ? initial.updatedAt : null,
  errorMessage: null,
  source: initial.source,
});
const toastMessageRef = ref<string>('');
let toastTimer: number | null = null;
let inflightSyncPromise: Promise<boolean> | null = null;

function showToast(message: string): void {
  toastMessageRef.value = message;
  if (typeof window === 'undefined') {
    return;
  }
  if (toastTimer !== null) {
    window.clearTimeout(toastTimer);
  }
  toastTimer = window.setTimeout(() => {
    toastMessageRef.value = '';
    toastTimer = null;
  }, 3200);
}

function savePayloadToStorage(key: string, updatedAt: string): void {
  if (typeof window === 'undefined') {
    return;
  }
  const payload: BudgetPersistedState = {
    version: 1,
    updatedAt,
    mortgageConfig: mortgageConfigRef.value,
    annualFixedExpenses: annualExpensesRef.value,
    monthlyRecords: monthlyRecordsRef.value,
  };
  try {
    window.localStorage.setItem(key, JSON.stringify(payload));
  } catch {
    // 忽略隱私模式或配額上限例外
  }
}

function persistState(): void {
  const now = new Date().toISOString();
  updatedAtRef.value = now;
  isCustomizedRef.value = true;
  syncStateRef.value = {
    ...syncStateRef.value,
    source: 'local',
  };
  savePayloadToStorage(STORAGE_KEY, now);
}

/**
 * 全站單一事實來源（SSOT）收支資料狀態與 localStorage 持久化 Composable
 */
export function useBudgetStore() {
  const computedMonthlyRecords = computed(() =>
    monthlyRecordsRef.value.map((rec) => computeMonthlyRecord(rec, mortgageConfigRef.value)),
  );

  const availableYears = computed(() => {
    const years = new Set<number>();
    for (const rec of monthlyRecordsRef.value) {
      years.add(rec.year);
    }
    return [...years].sort((a, b) => a - b);
  });

  const activeYears = computed(() => {
    const years = new Set<number>();
    for (const rec of computedMonthlyRecords.value) {
      if (rec.hasLivingExpense) {
        years.add(rec.year);
      }
    }
    return [...years].sort((a, b) => a - b);
  });

  const latestKnownMortgageRate = computed<number>(() => {
    for (let idx = monthlyRecordsRef.value.length - 1; idx >= 0; idx -= 1) {
      const rec = monthlyRecordsRef.value[idx];
      if (rec && rec.mortgageRate !== null && rec.mortgageRate > 0) {
        return rec.mortgageRate;
      }
    }
    return 0.026;
  });

  /** 新增或更新單月紀錄，可選擇將房貸年利率批次套用至之後所有月份 */
  function upsertMonthlyRecord(record: MonthlyExpenseRecord, applyRateToFuture = false): void {
    const nextList = [...monthlyRecordsRef.value];
    const existingIndex = nextList.findIndex((item) => item.id === record.id);
    if (existingIndex >= 0) {
      nextList[existingIndex] = { ...record };
    } else {
      nextList.push({ ...record });
      nextList.sort((a, b) => a.id.localeCompare(b.id));
    }

    if (applyRateToFuture && record.mortgageRate !== null) {
      for (let i = 0; i < nextList.length; i += 1) {
        const current = nextList[i];
        if (current && current.id > record.id) {
          nextList[i] = {
            ...current,
            mortgageRate: record.mortgageRate,
          };
        }
      }
    }

    monthlyRecordsRef.value = nextList;
    persistState();
    showToast(
      applyRateToFuture
        ? `已儲存 ${record.id} 並同步套用利率至後續期數`
        : `已儲存 ${record.id} 開銷紀錄`,
    );
  }

  /** 刪除單月紀錄 */
  function deleteMonthlyRecord(id: string): void {
    monthlyRecordsRef.value = monthlyRecordsRef.value.filter((item) => item.id !== id);
    persistState();
    showToast(`已刪除 ${id} 紀錄`);
  }

  /** 批次將指定年利率套用至所有尚未填寫利率（mortgageRate === null）之未來月份 */
  function fillMissingMortgageRates(rate: number): number {
    let updatedCount = 0;
    monthlyRecordsRef.value = monthlyRecordsRef.value.map((rec) => {
      if (rec.mortgageRate === null) {
        updatedCount += 1;
        return { ...rec, mortgageRate: rate };
      }
      return rec;
    });
    if (updatedCount > 0) {
      persistState();
      showToast(`已為 ${updatedCount} 期未設定月份套用利率 ${(rate * 100).toFixed(3)}%`);
    }
    return updatedCount;
  }

  /** 新增或更新年度固定支出項目 */
  function upsertAnnualExpense(item: AnnualFixedExpense): void {
    const next = [...annualExpensesRef.value];
    const index = next.findIndex((existing) => existing.id === item.id);
    if (index >= 0) {
      next[index] = { ...item };
    } else {
      next.push({ ...item });
    }
    annualExpensesRef.value = next;
    persistState();
    showToast(`已儲存年度項目「${item.name}」`);
  }

  /** 刪除年度固定支出項目 */
  function deleteAnnualExpense(id: string): void {
    const target = annualExpensesRef.value.find((item) => item.id === id);
    annualExpensesRef.value = annualExpensesRef.value.filter((item) => item.id !== id);
    persistState();
    showToast(target ? `已刪除年度項目「${target.name}」` : '已刪除年度項目');
  }

  /** 將單筆年度支出快速入帳至指定年份對應月份之「額外支出」 */
  function applyAnnualExpenseToMonth(expense: AnnualFixedExpense, targetYear: number): boolean {
    const targetId = `${String(targetYear).padStart(4, '0')}/${String(expense.dueMonth).padStart(2, '0')}`;
    const existing = monthlyRecordsRef.value.find((rec) => rec.id === targetId);
    const noteEntry = `${expense.name} $${expense.annualAmount.toLocaleString('zh-TW')}`;

    if (existing) {
      const mergedNote =
        existing.extraNote === '' ? noteEntry : `${existing.extraNote}；${noteEntry}`;
      upsertMonthlyRecord({
        ...existing,
        extra: existing.extra + expense.annualAmount,
        extraNote: mergedNote,
      });
      return true;
    }

    upsertMonthlyRecord({
      id: targetId,
      year: targetYear,
      month: expense.dueMonth,
      electricity: 0,
      water: 0,
      gas: 0,
      management: 0,
      telecom: 0,
      extra: expense.annualAmount,
      extraNote: noteEntry,
      mortgageRate: latestKnownMortgageRate.value,
      mortgageOverride: null,
    });
    return true;
  }

  /** 產生完整 JSON 備份字串 */
  function exportBackupJson(): string {
    const payload: BudgetPersistedState = {
      version: 1,
      updatedAt: new Date().toISOString(),
      mortgageConfig: mortgageConfigRef.value,
      annualFixedExpenses: annualExpensesRef.value,
      monthlyRecords: monthlyRecordsRef.value,
    };
    return JSON.stringify(payload, null, 2);
  }

  /** 匯入 JSON 備份字串並驗證 Schema */
  function importBackupJson(jsonText: string): { readonly ok: boolean; readonly message: string } {
    const result = parseBackupJson(jsonText);
    if (!result.ok) {
      return { ok: false, message: result.error };
    }
    monthlyRecordsRef.value = [...result.data.monthlyRecords];
    annualExpensesRef.value = [...result.data.annualFixedExpenses];
    mortgageConfigRef.value = { ...result.data.mortgageConfig };
    persistState();
    showToast(
      `已成功還原 ${result.data.monthlyRecords.length} 期月度紀錄與 ${result.data.annualFixedExpenses.length} 筆年度支出`,
    );
    return { ok: true, message: '備份還原成功' };
  }

  /** 從 Google Sheets 原始試算表拉取最新資料並以試算表為主更新狀態 */
  async function syncFromGoogleSheets(options?: { readonly silent?: boolean }): Promise<boolean> {
    if (inflightSyncPromise) {
      return inflightSyncPromise;
    }

    const silent = options?.silent ?? false;
    syncStateRef.value = {
      ...syncStateRef.value,
      status: 'syncing',
      errorMessage: null,
    };

    const task = (async (): Promise<boolean> => {
      try {
        const payload = await fetchBudgetFromGoogleSheets(
          BUDGET_BASELINE.sourceSheetUrl,
          mortgageConfigRef.value,
        );
        monthlyRecordsRef.value = [...payload.monthlyRecords];
        annualExpensesRef.value = [...payload.annualFixedExpenses];
        updatedAtRef.value = payload.syncedAt;
        isCustomizedRef.value = false;
        syncStateRef.value = {
          status: 'synced',
          lastSyncedAt: payload.syncedAt,
          errorMessage: null,
          source: 'sheet',
        };
        savePayloadToStorage(SHEET_CACHE_KEY, payload.syncedAt);
        if (typeof window !== 'undefined') {
          try {
            window.localStorage.removeItem(STORAGE_KEY);
          } catch {
            // 忽略
          }
        }
        if (!silent) {
          showToast(
            `已從原始試算表更新（${payload.monthlyRecords.length} 期月度、${payload.annualFixedExpenses.length} 筆年度）`,
          );
        }
        return true;
      } catch (err) {
        const message =
          err instanceof Error && err.message ? err.message : '無法連線至 Google Sheets 試算表';
        syncStateRef.value = {
          ...syncStateRef.value,
          status: 'error',
          errorMessage: message,
        };
        if (!silent) {
          showToast(`試算表同步失敗：${message}`);
        }
        return false;
      } finally {
        inflightSyncPromise = null;
      }
    })();

    inflightSyncPromise = task;
    return task;
  }

  /** 重設回原始 收支.xlsx 基準資料 */
  function resetToBaseline(): void {
    monthlyRecordsRef.value = cloneBaselineRecords();
    annualExpensesRef.value = cloneBaselineAnnual();
    mortgageConfigRef.value = cloneBaselineMortgage();
    updatedAtRef.value = BUDGET_BASELINE.snapshotDate;
    isCustomizedRef.value = false;
    syncStateRef.value = {
      status: 'idle',
      lastSyncedAt: null,
      errorMessage: null,
      source: 'baseline',
    };
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
        window.localStorage.removeItem(SHEET_CACHE_KEY);
      } catch {
        // 忽略
      }
    }
    showToast('已重設回試算表原始基準資料');
  }

  return {
    sourceSheetUrl: BUDGET_BASELINE.sourceSheetUrl,
    snapshotDate: BUDGET_BASELINE.snapshotDate,
    monthlyRecords: monthlyRecordsRef,
    computedMonthlyRecords,
    annualFixedExpenses: annualExpensesRef,
    mortgageConfig: mortgageConfigRef,
    updatedAt: updatedAtRef,
    isCustomized: isCustomizedRef,
    syncState: syncStateRef,
    toastMessage: toastMessageRef,
    availableYears,
    activeYears,
    latestKnownMortgageRate,
    upsertMonthlyRecord,
    deleteMonthlyRecord,
    fillMissingMortgageRates,
    upsertAnnualExpense,
    deleteAnnualExpense,
    applyAnnualExpenseToMonth,
    exportBackupJson,
    importBackupJson,
    syncFromGoogleSheets,
    resetToBaseline,
    showToast,
  };
}
