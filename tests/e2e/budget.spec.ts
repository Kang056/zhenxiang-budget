import { expect, test } from '@playwright/test';

async function waitLoaderHidden(page: import('@playwright/test').Page): Promise<void> {
  await expect(page.getByTestId('route-loader')).toBeHidden({ timeout: 5000 });
}

test.describe('振翔居家收支總覽端到端驗收', () => {
  test('首頁總覽應載入核心 KPI 與圖表，並可透過導覽切換四大頁面', async ({ page }) => {
    await page.goto('/');
    await waitLoaderHidden(page);

    await expect(page.getByRole('heading', { name: '居家開銷與房貸總覽儀表板' })).toBeVisible();
    await expect(page.getByText('$107,717').first()).toBeVisible(); // 已入帳生活開銷合計 (25237 + 61668 + 20812)
    await expect(page.getByText('$1,043 / 月')).toBeVisible();

    const nav = page.getByRole('navigation', { name: '主要導覽' });

    // 切換至歷年統計與圖表
    await nav.getByRole('link', { name: '歷年統計與圖表' }).click();
    await waitLoaderHidden(page);
    await expect(page.getByRole('heading', { name: '歷年統計與互動圖表' })).toBeVisible();
    await expect(page.getByText('$361,932').first()).toBeVisible(); // 2026 整年含房貸

    // 切換至年度固定支出
    await nav.getByRole('link', { name: '年度固定支出' }).click();
    await waitLoaderHidden(page);
    await expect(page.getByRole('heading', { name: '年度固定支出與月均攤提' })).toBeVisible();
    await expect(page.getByText('$12,511').first()).toBeVisible();
    await expect(page.getByRole('cell', { name: '房屋稅' })).toBeVisible();
  });

  test('月度帳本應支援日期、支出項目與關鍵字篩選，並可即時編輯儲存與重整持久化', async ({
    page,
  }) => {
    await page.goto('/#/ledger');
    await waitLoaderHidden(page);

    // 搜尋「房屋稅」應只剩 2026/05
    await page.getByLabel('關鍵字搜尋（月份／額外支出說明）').fill('房屋稅');
    await expect(page.getByText('2026/05', { exact: true })).toBeVisible();
    await expect(page.getByText('符合 1 期')).toBeVisible();
    expect(page.url()).toContain('q=');

    // 開啟編輯彈窗修改 2026/05 額外支出為 7000 並儲存
    await page.getByRole('button', { name: '編輯' }).first().click();
    const extraInput = page.getByLabel('額外支出', { exact: true });
    await extraInput.fill('7000');
    await page.getByRole('button', { name: '儲存開銷' }).click();

    // 驗證數值即時更新且重整後依然保留（localStorage 持久化）
    await expect(page.getByText('$7,000').first()).toBeVisible();
    await page.reload();
    await waitLoaderHidden(page);
    await expect(page.getByText('$7,000').first()).toBeVisible();
  });
});
