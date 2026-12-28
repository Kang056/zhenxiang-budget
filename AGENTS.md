# AGENTS.md — 振翔居家收支總覽（Zhenxiang Budget）AI 開發規範

> **核心管理原則**：用「確定性的工具（Deterministic Tools）」去約束「機率性的產出（Probabilistic Outputs）」。  
> 本文件為專案持久化認識檔，供所有 AI Coding Agent 與協作者於新對話開局時直接載入。修改任何程式碼前，**必須先完整閱讀本文件、[`docs/SA_SD_SPEC.md`](./docs/SA_SD_SPEC.md) 與 [`docs/DESIGN_SYSTEM.md`](./docs/DESIGN_SYSTEM.md)**，並嚴格遵守所有紅線、架構契約與 Git 開發流程。

---

## 一、專案定位、技術棧與目錄速查

### 1.1 專案定位與核准技術棧

本專案為「振翔居家收支總覽」靜態單頁應用（SPA），將 `收支.xlsx`（不含「月度收支」分頁）之 30 年房貸與居家開銷帳本、歷年總表、統計圖表與年度固定支出完整網頁化，採用以下唯一核准之技術棧：

- **前端框架**：`vue@^3.5.47`（`<script setup lang="ts">`，全面使用 Composition API）
- **路由系統**：`vue-router@^4.6.5`（`createWebHashHistory()`，支援 `#/`、`#/ledger`、`#/analytics`、`#/annual` 與 URL Query 雙向同步）
- **樣式系統**：`tailwindcss@^4.1.4` + `@tailwindcss/vite`（以 `src/styles/tokens.css` `@theme` Design Tokens 驅動，詳見 [`docs/DESIGN_SYSTEM.md`](./docs/DESIGN_SYSTEM.md)）
- **動效引擎**：`gsap@^3.15.1`（含 `ScrollTrigger`，全面尊重 `prefers-reduced-motion: reduce`）
- **字型與離線資產**：`@fontsource/noto-serif-tc` 與本地靜態圖示 `public/favicon.svg`（禁止依賴外部 CDN 載入關鍵字型）
- **建置與測試**：`vite@^8.4.3`、`typescript@^5.9.3`、`vue-tsc@^3.4.1`、`vitest@^5.1.2`、`@playwright/test@^1.66.0`

### 1.2 專案目錄結構速查

```text
zhenxiang-budget/
├── docs/
│   ├── SA_SD_SPEC.md                 # 系統分析與系統設計完整規格書
│   ├── DESIGN_SYSTEM.md              # 系統一致性設計規範與共用元件契約
│   └── adr/                          # 架構決策紀錄（ADR-001 ~ ADR-003）
├── public/
│   └── favicon.svg                   # 居家帳本品牌 SVG 圖示
├── src/
│   ├── main.ts                       # 應用進入點（載入字型、tokens/motion/print 樣式與 Router）
│   ├── App.vue                       # 全站骨架（RouteTransitionLoader / AppHeader / RouterView / AppFooter）
│   ├── router/index.ts               # Layer 5：四大頁面懶載入 Hash 路由表
│   ├── views/                        # Layer 4：OverviewView / LedgerView / AnalyticsView / AnnualExpensesView
│   ├── components/                   # Layer 3：ui/（零業務依賴 Base* 元件）與 layout/、charts/、ledger/、annual/
│   ├── composables/                  # Layer 2：響應式狀態與持久化（useBudgetStore / useBudgetFilter / useMotion）
│   ├── utils/                        # Layer 1：純函式引擎（mortgage / formatters / budgetFilter / budgetStats / exporters）
│   ├── data/                         # Layer 1：唯讀結構化基準資料（baselineData.json / baseline.ts）
│   ├── types/budget.ts               # Layer 0：零依賴純 TypeScript 型別契約
│   └── styles/                       # tokens.css（@theme）、motion.css（CSS3 動效）、print.css（列印專用）
├── tests/
│   ├── unit/                         # Vitest（data-integrity / mortgage-and-filter / stats-and-export）
│   └── e2e/                          # Playwright 瀏覽器端到端測試（budget.spec.ts）
├── AGENTS.md                         # 本規範文件
├── eslint.config.js                  # ESLint 9 零容忍 Flat Config
├── .dependency-cruiser.cjs           # 嚴格單向五層架構邊界規則
├── knip.json                         # 死碼與未使用依賴掃描設定
└── package.json                      # 腳本與套件清單
```

### 1.3 常用開發與檢查指令速查

| 指令                | 用途                            | 說明                                                                                        |
| :------------------ | :------------------------------ | :------------------------------------------------------------------------------------------ |
| `npm run dev`       | 啟動本機開發伺服器              | 預設掛載於 `/`                                                                              |
| `npm run check:all` | 執行全部確定性靜態護欄          | 依序執行 `typecheck` → `lint` → `format:check` → `check:arch` → `check:deadcode`（CI 必過） |
| `npm run format`    | 自動格式化並排序 Tailwind class | Prettier + `prettier-plugin-tailwindcss`                                                    |
| `npm run test:unit` | 執行資料完整性與行為單元測試    | `vitest run`（CI 必過）                                                                     |
| `npm run build`     | 建置正式環境靜態產物            | 輸出至 `dist/`（CI 必過）                                                                   |
| `npm run preview`   | 本機預覽正式建置產物            | 驗證正式環境分包與靜態資產                                                                  |
| `npm run test:e2e`  | 執行 Playwright 端到端驗收      | 自動啟動本機開發伺服器（`:4173`）並以 Chromium 實測關鍵互動路徑                             |

---

## 二、事前約束與高風險踩雷紅線（Context Guardrails）

### 2.1 嚴格禁止事項（Anti-Patterns）

1. **禁止型別逃生門**：全面禁止 `any`、`@ts-ignore`、`@ts-expect-error`、`@ts-nocheck`、`eslint-disable`、非空斷言運算子 `!`（`@typescript-eslint/no-non-null-assertion`）與非必要之 `as` 型別斷言（僅允許 `as const` 與最小範圍窄化；全面禁止 `as unknown as T`）。
2. **禁止私自引入新套件**：未經人類開發者明確核准，不得於 `package.json` 新增任何 UI 框架、狀態管理庫、圖表庫或工具庫。
3. **禁止寫死 Magic Values 與未登錄色票**：樣式層禁止散落任意色碼（如 `bg-[#123456]`）或 Tailwind 預設色票（如 `bg-red-800`、`text-white`），一律使用 [`docs/DESIGN_SYSTEM.md`](./docs/DESIGN_SYSTEM.md) 定義的語義 Token。
4. **禁止跨層或反向依賴**：禁止 `components/` 直接匯入 `data/` 或操作 `window.location` / `localStorage`；禁止 `utils/` 匯入 Vue 響應式 API 或瀏覽器 DOM（除明確隔離的匯出下載函式外）。
5. **禁止過時或不安全語法**：全面禁止 Vue 2 Options API、`<script>` 非 setup 寫法、全域 Event Bus、以及 `v-html`。
6. **禁止破壞基準資料正確性**：未經使用者明確指示，禁止竄改 `src/data/baselineData.json` 中自 `收支.xlsx` 核實的歷史實帳金額。
7. **禁止無意義的 Mock 單元測試**：以驗證真實計算與篩選行為為核心。

### 2.2 本專案專屬高風險踩雷點

1. **靜態路徑相容（`BASE_URL`）**：所有靜態資產路徑透過 `resolveAssetUrl()` 結合 `import.meta.env.BASE_URL` 組合。
2. **動畫效能與無障礙**：`motion.css` 僅動畫化 `transform`/`opacity`；所有 GSAP 動畫以 `gsap.context()` 封裝並於 `onBeforeUnmount` 呼叫 `ctx.revert()`；全面尊重 `prefers-reduced-motion: reduce`。
3. **Vite 8（Rolldown）分包語法**：`rollupOptions.output.manualChunks` 必須使用函式形式 `manualChunks(id: string)`。
4. **房貸公式與合計口徑**：`grandTotal` 一律等於 `livingTotal + mortgageAmount`，嚴禁重演原 Excel 誤將年利率小數計入總計之錯誤。
5. **LF 換行符與 Prettier 收斂**：提交前必跑 `npm run format` → `npm run check:all` → 檢查 `git status --short`。

### 2.3 語言與命名風格規約

- 回覆、註解、JSDoc、測試描述與文件一律使用**繁體中文（zh-TW）**，專有名詞與程式識別符保留英文。
- Vue 基礎元件統一加 `Base` 前綴；Composables 加 `use` 前綴；型別檔採 PascalCase 禁止 `I` 前綴。

---

## 三、編譯期與靜態分析護欄

所有修改皆必須通過 `npm run check:all`（`typecheck` → `lint` → `format:check` → `check:arch` → `check:deadcode`）與 `npm run test:unit`、`npm run build`。

### 3.1 嚴格單向五層架構邊界（`dependency-cruiser` 強制規則）

```text
Layer 5: src/router/        ──▶ 路由設定（僅依賴 views/）
            │
Layer 4: src/views/         ──▶ 頁面容器（依賴 components/、composables/、utils/、types/）
            │
Layer 3: src/components/    ──▶ ui/（基礎元件）◀── layout/、charts/、ledger/、annual/（領域元件）
            │
Layer 2: src/composables/   ──▶ 響應式狀態、持久化、URL Query 同步、GSAP 動效（依賴 data/、utils/、types/）
            │
Layer 1: src/utils/ & src/data/ ──▶ utils/（純函式引擎，僅依賴 types/）｜ data/（唯讀基準資料，僅依賴 types/）
            │
Layer 0: src/types/         ──▶ 零依賴純型別契約
```

---

## 四、Git 工作流紀律

1. 禁止直接在 `main` 開發；從 `main` 開立語義化功能分支（`feat/`、`fix/`、`refactor/`、`docs/`、`chore/`）。
2. 每完成一個獨立可驗證的最小功能單元並通過檢查後立即 `git commit`，Commit Message 使用語義前綴搭配繁體中文。
3. 合併回 `main` 一律使用 `git merge --no-ff <branch>`，合併完成後刪除已合併功能分支（`git branch -d <branch>`）。
