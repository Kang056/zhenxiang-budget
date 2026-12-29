/**
 * Layer 0：零依賴純 TypeScript 領域型別契約
 */

/** 六大居家生活支出欄位鍵名 */
export type LivingCategoryKey =
  'electricity' | 'water' | 'gas' | 'management' | 'telecom' | 'extra';

/** 所有可篩選支出項目鍵名（含房貸） */
export type ExpenseCategoryKey = LivingCategoryKey | 'mortgage';

/** 支出項目中繼資料定義 */
export interface ExpenseCategoryMeta {
  readonly key: ExpenseCategoryKey;
  readonly label: string;
  readonly shortLabel: string;
  readonly colorVar: string;
  readonly hexFallback: string;
  readonly billingCycleNote: string;
}

/** 房貸核心參數設定 */
export interface MortgageConfig {
  readonly principal: number;
  readonly totalMonths: number;
  readonly startYearMonth: string;
}

/** 單月開銷原始紀錄 */
export interface MonthlyExpenseRecord {
  readonly id: string; // YYYY/MM
  readonly year: number;
  readonly month: number; // 1..12
  readonly electricity: number;
  readonly water: number;
  readonly gas: number;
  readonly management: number;
  readonly telecom: number;
  readonly extra: number;
  readonly extraNote: string;
  /** 年利率小數（例如 0.026 代表 2.600%）；null 表示尚未填入利率 */
  readonly mortgageRate: number | null;
  /** 人工覆寫房貸月付金；null 時依 PMT 公式自動計算 */
  readonly mortgageOverride: number | null;
}

/** 單月開銷含衍生統計欄位 */
export interface ComputedMonthlyRecord extends MonthlyExpenseRecord {
  /** 六大生活支出合計（不含房貸） */
  readonly livingTotal: number;
  /** 當月房貸實付／試算金額 */
  readonly mortgageAmount: number;
  /** 單月含房貸總計（livingTotal + mortgageAmount） */
  readonly grandTotal: number;
  /** 是否已有任何生活開銷紀錄 */
  readonly hasLivingExpense: boolean;
  /** 房貸期數（1..360，超出則為 null） */
  readonly periodIndex: number | null;
  /** 該月所選篩選項目小計 */
  readonly selectedTotal: number;
}

/** 年度固定支出類別 */
export type AnnualExpenseCategory = '稅' | '保險' | 'AI';

/** 年度固定支出項目（對應「年度支出」分頁） */
export interface AnnualFixedExpense {
  readonly id: string;
  readonly category: AnnualExpenseCategory;
  readonly name: string;
  readonly annualAmount: number;
  readonly dueMonth: number; // 1..12
  readonly note: string;
}

/** 基準資料檔案結構 */
export interface BudgetBaselineDataset {
  readonly sourceSheetUrl: string;
  readonly snapshotDate: string;
  readonly mortgageConfig: MortgageConfig;
  readonly annualFixedExpenses: readonly AnnualFixedExpense[];
  readonly monthlyRecords: readonly MonthlyExpenseRecord[];
}

/** 本地持久化資料結構 */
export interface BudgetPersistedState {
  readonly version: 1;
  readonly updatedAt: string;
  readonly mortgageConfig: MortgageConfig;
  readonly annualFixedExpenses: readonly AnnualFixedExpense[];
  readonly monthlyRecords: readonly MonthlyExpenseRecord[];
}

/** 帳本排序選項 */
export type LedgerSortOption =
  'date-asc' | 'date-desc' | 'living-desc' | 'living-asc' | 'grand-desc' | 'grand-asc';

/** 帳本篩選條件狀態 */
export interface BudgetFilterState {
  query: string;
  year: string; // 'all' | 'active' | '2025' | '2026' ...
  fromMonth: string; // '' | 'YYYY/MM'
  toMonth: string; // '' | 'YYYY/MM'
  categories: ExpenseCategoryKey[];
  minAmount: number | null;
  maxAmount: number | null;
  onlyActive: boolean;
  sortBy: LedgerSortOption;
}

/** 篩選區間統計摘要 */
export interface BudgetSummaryMetrics {
  readonly recordCount: number;
  readonly activeMonthCount: number;
  readonly totalLiving: number;
  readonly totalMortgage: number;
  readonly totalGrand: number;
  readonly totalSelected: number;
  readonly averageLivingPerActiveMonth: number;
  readonly averageGrandPerMonth: number;
  readonly peakLivingRecord: ComputedMonthlyRecord | null;
  readonly categoryTotals: Readonly<Record<ExpenseCategoryKey, number>>;
}

/** 歷年年度彙總列（對應「歷年總表」） */
export interface YearlySummaryRow {
  readonly year: number;
  readonly monthCount: number;
  readonly activeMonthCount: number;
  readonly electricity: number;
  readonly water: number;
  readonly gas: number;
  readonly management: number;
  readonly telecom: number;
  readonly extra: number;
  readonly livingTotal: number;
  readonly mortgageTotal: number;
  readonly grandTotal: number;
}

/** 圓環圖／佔比清單項目 */
export interface CategoryShareItem {
  readonly key: ExpenseCategoryKey;
  readonly label: string;
  readonly colorVar: string;
  readonly amount: number;
  readonly percentage: number;
}

/** 年度支出 12 個月繳費熱度列 */
export interface MonthlyDueBucket {
  readonly month: number;
  readonly totalAmount: number;
  readonly items: readonly AnnualFixedExpense[];
}

/** 房貸利率敏感度試算列 */
export interface MortgageSensitivityRow {
  readonly rate: number;
  readonly monthlyPayment: number;
  readonly totalPayment: number;
  readonly totalInterest: number;
  readonly diffFromBaseMonthly: number;
}

/** 30 年房貸本金／利息逐期攤銷進度彙總 */
export interface MortgageAmortizationSummary {
  readonly totalPeriods: number;
  readonly paidPeriods: number;
  readonly remainingPeriods: number;
  readonly totalPrincipal: number;
  readonly totalInterest: number;
  readonly totalAmount: number;
  readonly paidPrincipal: number;
  readonly paidInterest: number;
  readonly paidAmount: number;
  readonly remainingPrincipal: number;
  readonly remainingInterest: number;
  readonly remainingAmount: number;
  readonly principalProgressPercent: number;
  readonly periodProgressPercent: number;
}

/** AES-256-GCM 加密載荷（搭配 PBKDF2-SHA256 金鑰衍生） */
export interface AesGcmVaultPayload {
  readonly algorithm: 'AES-256-GCM';
  readonly kdf: 'PBKDF2-SHA256';
  readonly iterations: number;
  readonly salt: string;
  readonly iv: string;
  readonly ciphertext: string;
}

/** Google Sheets 線上同步狀態 */
export type SheetSyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

/** 試算表同步狀態與資料來源摘要 */
export interface SheetSyncState {
  readonly status: SheetSyncStatus;
  readonly lastSyncedAt: string | null;
  readonly errorMessage: string | null;
  readonly source: 'baseline' | 'sheet' | 'local';
}

/** 從 Google Sheets 擷取並解析完成的資料載荷 */
export interface GoogleSheetSyncPayload {
  readonly monthlyRecords: readonly MonthlyExpenseRecord[];
  /** 若「年度支出」分頁可讀取則帶入最新清單；否則為 null（不阻塞月度同步） */
  readonly annualFixedExpenses: readonly AnnualFixedExpense[] | null;
  readonly syncedAt: string;
}
