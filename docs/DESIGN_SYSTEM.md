# DESIGN_SYSTEM.md — 振翔居家收支總覽設計規範與元件契約

> 本文件定義「振翔居家收支總覽」之視覺識別、Design Tokens（`src/styles/tokens.css`）、圖表配色契約、動效規範與共用基礎元件（`src/components/ui/Base*.vue`）介面。  
> **強制規範**：嚴禁在元件中寫死任意色碼（如 `bg-[#123456]`）或使用未登錄之 Tailwind 預設色票（如 `bg-red-800`、`text-white`），一律使用本文件登錄之語義 Token。

---

## 一、設計語言與風格定位

- **視覺主題**：**Editorial Ledger（溫潤書頁帳本風）** — 結合專業私人財務報表的清晰層級與沉穩紙本帳冊的舒適閱讀感。
- **字型系統**：
  - 標題字體：`--font-serif`（`@fontsource/noto-serif-tc`, `Georgia`, `serif`）— 展現帳冊標題的儀式感與辨識度。
  - 內文與介面：`--font-sans`（系統黑體）搭配 `tabular-nums` 等寬數字排版，確保所有金額欄位上下精準對齊。
  - 數據／代碼：`--font-mono`（等寬字型，用於年月編號與利率小數）。

---

## 二、Design Tokens（`src/styles/tokens.css` `@theme` 契約）

### 2.1 表面與文字語義色票

| Token 名稱         | 色值      | 用途說明                           |
| :----------------- | :-------- | :--------------------------------- |
| `canvas`           | `#f6f3ec` | 全站溫潤米白畫布背景               |
| `surface`          | `#fffdf9` | 卡片、表格、彈窗主要表面           |
| `surface-muted`    | `#efeae0` | 次要區塊、表頭、輸入框微底色       |
| `surface-elevated` | `#ffffff` | 懸浮提示框（Tooltip）與高亮卡片    |
| `ink`              | `#1c2623` | 主要內文與金額數字（高對比墨綠黑） |
| `ink-secondary`    | `#4b5954` | 次要說明文字與表頭標籤             |
| `ink-muted`        | `#74827d` | 輔助提示、零值弱化與次要軸線文字   |
| `ink-inverse`      | `#faf8f3` | 深色按鈕與強調底色上的反白文字     |
| `border`           | `#dcd4c6` | 標準卡片與表格邊框                 |
| `border-strong`    | `#bfb4a1` | 聚焦或強調分隔線                   |

### 2.2 品牌與狀態語義色票

| Token 名稱     | 色值      | 用途說明                             |
| :------------- | :-------- | :----------------------------------- |
| `brand`        | `#1e5c4a` | 主品牌深翡翠綠（主要按鈕、作用頁籤） |
| `brand-hover`  | `#154638` | 主按鈕 Hover 狀態                    |
| `brand-soft`   | `#e3f0eb` | 品牌淡底（作用標籤、選中項目底色）   |
| `accent`       | `#b97a28` | 暖琥珀金（強調重點、房貸進度、提示） |
| `accent-soft`  | `#f8eedc` | 琥珀淡底                             |
| `danger`       | `#b33b2e` | 刪除、警示、超支提醒                 |
| `danger-soft`  | `#fae9e6` | 警示淡底                             |
| `success`      | `#267355` | 儲存成功、低支出正向狀態             |
| `success-soft` | `#e4f3ec` | 成功淡底                             |

### 2.3 支出項目專屬視覺識別色票（表格標籤與 SVG 圖表共用）

為確保使用者在帳本表格、堆疊長條圖、圓環圖與歷年比較圖之間具備「一眼辨識」的色彩一致性，定義七大項目專屬 Token：

| Token 名稱        | 色值      | 對應支出項目       |
| :---------------- | :-------- | :----------------- |
| `cat-electricity` | `#d98a1c` | 電費（暖電金）     |
| `cat-water`       | `#2680a6` | 水費（清泉藍）     |
| `cat-gas`         | `#c85a32` | 瓦斯費（焰橘紅）   |
| `cat-management`  | `#2b6e57` | 管理費（社區綠）   |
| `cat-telecom`     | `#5b5ea6` | 電信費（光纖靛）   |
| `cat-extra`       | `#9e4770` | 額外支出（梅果紫） |
| `cat-mortgage`    | `#3d4f5c` | 房貸（沉穩岩藍）   |

---

## 三、共用基礎元件契約（`src/components/ui/`）

`src/components/ui/` 內所有元件皆為**零業務依賴**純展示／互動元件（僅可匯入 `src/types/` 與 `src/utils/`）：

1. **`BaseCard.vue`**：統一卡片容器，支援 `padding`（`'none' | 'sm' | 'md' | 'lg'`）與 `elevated`（boolean）。
2. **`BaseButton.vue`**：統一按鈕元件，支援 `variant`（`'primary' | 'secondary' | 'ghost' | 'danger'`）、`size`（`'sm' | 'md'`）、`type`（`'button' | 'submit'`）、`disabled`。
3. **`BaseBadge.vue`**：語義狀態／項目色票膠囊標籤，支援 `tone`（`'brand' | 'accent' | 'neutral' | 'danger' | 'success'`）。
4. **`BaseStatTile.vue`**：KPI 統計卡片，含標題、格式化金額大字（`tabular-nums`）、副標與強調色條。
5. **`BaseModal.vue`**：無障礙對話框（支援 `Escape` 關閉、背景遮罩點擊關閉、標題與頁尾插槽）。
6. **`BaseEmptyState.vue`**：空資料或篩選無結果提示元件，附重設按鈕插槽。

---

## 四、動效與無障礙規範

- **GPU 優先**：`src/styles/motion.css` 僅動畫化 `transform` 與 `opacity`，禁止動畫化 `width`/`height`/`top`/`left`。
- **GSAP 管理**：一律透過 `src/composables/useMotion.ts` 封裝 `gsap.context()`，並於 `onBeforeUnmount` 呼叫 `ctx.revert()` 釋放記憶體。
- **動態減弱保護**：使用者啟用 `prefers-reduced-motion: reduce` 時，JS 端跳過 GSAP 補間動畫，CSS 端停用所有轉場與關鍵影格動畫。
- **路由切換載入器**：初次進入或切換主要頁籤時，透過 `RouteTransitionLoader.vue` 顯示品牌 Logo 載入動畫（依規範於互動測試中以 `data-testid="route-loader"` 可明確等待隱藏）。
