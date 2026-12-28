# ADR-002：純前端持久化、基準資料分離與房貸 PMT 計算引擎

- **狀態**：已核准（Accepted）
- **日期**：2026-12-28

## 背景

使用者需要在純靜態網頁中輸入與修改每個月的開銷、調整房貸年利率、並保留跨次瀏覽的修改紀錄，同時仍能隨時比對或回復至原始 `收支.xlsx` 的基準資料。

## 決策

1. **基準資料不可變（Immutable Baseline）**：將 `收支.xlsx` 之 `2025`～`2055`（精確 360 期 `2025/06`～`2055/05`）與 `年度支出` 轉出為唯讀 `src/data/baselineData.json`。
2. **本地持久化（`localStorage`）＋ JSON/CSV 雙向匯出**：使用者所有新增、修改與刪除皆透過 `useBudgetStore` 即時寫入 `localStorage`（鍵名 `zhenxiang-budget-v1`），並支援完整 JSON 備份／匯入與 UTF-8 BOM CSV 匯出（相容 Excel / Google Sheets）。
3. **修正原試算表兩項公式瑕疵**：
   - 單月含房貸合計嚴格定義為 `livingTotal + mortgageAmount`，修正原試算表 `SUM(H:K)` 誤把年利率小數計入總計的問題。
   - 房貸月付金於 `src/utils/mortgage.ts` 實作與 Excel `=ROUNDUP(PMT(rate/12, 360, -6250000), 0)` 數學等價之純函式，並支援批次將最新年利率套用至後續期數。

## 影響

- 零後端部署成本，開啟即用且資料立即可編輯與保存。
- 計算結果與原試算表所有有效數據 100% 精準核對，同時排除原始浮點誤差。
