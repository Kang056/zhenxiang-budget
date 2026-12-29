# 振翔居家收支總覽（Zhenxiang Budget）

將 `收支.xlsx`（不含「月度收支」分頁）之 30 年房貸與居家開銷帳本、歷年總表、年度固定支出與互動式統計圖表完整網頁化之純前端單頁應用（SPA）。

- **線上部署網址**：[GitHub Pages（zhenxiang-budget）](https://kang056.github.io/zhenxiang-budget/)
- **原始資料參考**：[Google Sheets 試算表](https://docs.google.com/spreadsheets/d/1SWRokIFs-hOQAg9oZM9phiVz0ILhtzYk/edit?usp=drive_link&ouid=114350540849050590913&rtpof=true&sd=true)
- **核心規範與設計文件**：
  - [SA / SD 系統分析與系統設計規格書](./docs/SA_SD_SPEC.md)
  - [設計系統與共用元件契約](./docs/DESIGN_SYSTEM.md)
  - [架構決策紀錄（ADR-001 ~ ADR-003）](./docs/adr/)
  - [AI 與工程開發護欄規範](./AGENTS.md)

## 核心功能

1. **總覽儀表板（`#/`）**：核心 KPI 指標、年度範圍切換、月度開銷堆疊長條圖、項目佔比圓環圖、30 年房貸進度與未設利率一鍵健檢、CSV／JSON 匯出與還原。
2. **月度帳本與多維度篩選（`#/ledger`）**：支援日期起訖（`from`/`to`）、快速年份、支出項目複選、金額區間、關鍵字搜尋與 6 種排序，全面與 Hash URL Query 雙向同步；支援總覽表／卡片雙檢視與即時新增／修改／刪除月度開銷（含 PMT 房貸試算與同步套用利率至後續月份）。
3. **歷年統計與互動圖表（`#/analytics`）**：四款零外部依賴純 SVG 互動圖表（歷年比較、結構圓環、單月堆疊、趨勢折線）、完整「歷年總表」與房貸利率升息敏感度試算表。
4. **年度固定支出（`#/annual`）**：對應「年度支出」分頁（稅／保險／AI），提供 12 個月繳費高峰熱度分布、完整 CRUD 與「一鍵入帳至月度帳本額外支出」。

## 快速啟動與品質檢查

```bash
npm install
npm run dev         # 啟動本機開發伺服器
npm run check:all   # 執行 typecheck + lint + format:check + check:arch + check:deadcode
npm run test:unit   # 執行 Vitest 單元測試（13 項驗證）
npm run test:e2e    # 執行 Playwright 端到端驗收測試
npm run build       # 建置正式環境靜態產物（dist/）
```
