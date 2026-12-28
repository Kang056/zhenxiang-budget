/**
 * Layer 1：純函式格式化與靜態資源路徑工具
 */

const TWD_FORMATTER = new Intl.NumberFormat('zh-TW', {
  maximumFractionDigits: 0,
});

/**
 * 格式化新台幣整數金額（例如 25022 -> "$25,022"）
 */
export function formatCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const sign = safe < 0 ? '-' : '';
  return `${sign}$${TWD_FORMATTER.format(Math.abs(safe))}`;
}

/**
 * 格式化精簡金額供圖表 Y 軸使用（例如 35000 -> "$3.5萬"）
 */
export function formatCompactCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (Math.abs(safe) >= 10_000) {
    const wan = safe / 10_000;
    const digits = Number.isInteger(wan) ? 0 : 1;
    return `$${wan.toFixed(digits)}萬`;
  }
  return formatCurrency(safe);
}

/**
 * 格式化年利率（小數轉百分比字串，例如 0.026 -> "2.600%"）
 */
export function formatInterestRate(rate: number | null): string {
  if (rate === null || !Number.isFinite(rate)) {
    return '未設定';
  }
  return `${(rate * 100).toFixed(3)}%`;
}

/**
 * 格式化百分比佔比（例如 0.246 -> "24.6%"）
 */
export function formatPercent(ratio: number, digits = 1): string {
  if (!Number.isFinite(ratio)) {
    return '0.0%';
  }
  return `${(ratio * 100).toFixed(digits)}%`;
}

/**
 * 組合 YYYY/MM 標準月份鍵值
 */
export function formatYearMonth(year: number, month: number): string {
  return `${String(year).padStart(4, '0')}/${String(month).padStart(2, '0')}`;
}

/**
 * 解析靜態資源路徑，確保在子路徑部署（如 GitHub Pages）仍正常載入
 */
export function resolveAssetUrl(relativePath: string): string {
  const base = import.meta.env.BASE_URL ?? '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const normalizedPath = relativePath.replace(/^\/+/, '');
  return `${normalizedBase}${normalizedPath}`;
}
