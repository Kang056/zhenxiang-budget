# ADR-001：嚴格單向五層前端架構與靜態護欄設計

- **狀態**：已核准（Accepted）
- **日期**：2026-12-28

## 背景

本專案為純前端靜態單頁應用（SPA），需要同時承載 30 年（360 期）月度帳本、多維度即時篩選、房貸 PMT 試算、跨年統計彙總與年度支出管理。為防止業務邏輯散落於 Vue 模板中導致難以測試與維護，需要建立確定性的架構邊界。

## 決策

採用嚴格單向五層架構並以 `dependency-cruiser` 於 CI 與本機檢查強制約束：

1. **Layer 0 `src/types/`**：零依賴純 TypeScript 型別契約。
2. **Layer 1 `src/utils/` 與 `src/data/`**：彼此隔離；`utils/` 僅含純函式與型別，`data/` 僅含自 `收支.xlsx` 轉換之唯讀基準資料。
3. **Layer 2 `src/composables/`**：響應式狀態（`useBudgetStore`）、URL Query 同步（`useBudgetFilter`）與 GSAP 動效封裝（`useMotion`）。
4. **Layer 3 `src/components/`**：`ui/` 為零業務依賴基礎元件；領域元件（`charts/`、`ledger/`、`annual/`、`layout/`）嚴禁直接匯入 `src/data/`。
5. **Layer 4 `src/views/` 與 Layer 5 `src/router/`**：頁面組合與懶載入 Hash 路由。

## 影響

- 所有核心計算、房貸公式、篩選與統計邏輯皆為純函式，不依賴 DOM 或 Vue 實例即可由 Vitest 直接驗證。
- 靜態分析護欄（`vue-tsc` + `eslint` + `prettier` + `depcruise` + `knip`）將確保未來重構不破壞分層邊界。
