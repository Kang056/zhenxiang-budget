# ADR-003：零外部依賴純 SVG 互動式統計圖表方案

- **狀態**：已核准（Accepted）
- **日期**：2026-12-28

## 背景

`收支.xlsx` 包含各年度月度堆疊柱狀圖與歷年跨年比較長條圖，且網頁版需支援依篩選條件即時重繪、項目佔比分析與趨勢檢視。同時專案規範嚴格限制未經核准不得新增大型第三方套件。

## 決策

於 `src/components/charts/` 以 Vue 3 + TypeScript + 原生 SVG 打造四款專屬互動圖表元件：

1. `StackedMonthlyBarChart.vue`：月度各支出項目堆疊長條圖（支援點擊月份編輯與 hover 細項提示）。
2. `CategoryDonutChart.vue`：支出項目結構佔比圓環圖。
3. `YearlyComparisonBarChart.vue`：歷年跨年支出比較長條圖（支援堆疊／群組對比與年度點擊鑽取）。
4. `TrendLineChart.vue`：月度支出趨勢折線／面積圖（支援生活開銷與含房貸雙曲線對比）。

## 影響

- 維持最小正式建置體積（零額外圖表依賴，完全符合 `package.json` 核准技術棧）。
- 所有圖表色彩直接綁定 `src/styles/tokens.css` 的 `--color-cat-*` Design Tokens，視覺高度統一。
- 具備完整無障礙 `role="img"`、`aria-label`、響應式 `viewBox` 與鍵盤焦點提示。
