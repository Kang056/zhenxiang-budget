import { expect, test } from '@playwright/test';

async function waitLoaderHidden(page: import('@playwright/test').Page): Promise<void> {
  await expect(page.getByTestId('route-loader')).toBeHidden({ timeout: 5000 });
}

test.describe('振翔居家收支總覽端到端驗收', () => {
  test('預設應為檢視模式並隱藏編輯功能，且可正常瀏覽四大頁面與 KPI', async ({ page }) => {
    await page.goto('/');
    await waitLoaderHidden(page);

    // 預設應為檢視模式，隱藏新增與編輯入口
    const modeSwitch = page.getByTestId('edit-mode-switch');
    await expect(modeSwitch).toHaveAttribute('aria-checked', 'false');
    await expect(modeSwitch).toContainText('檢視模式');
    await expect(page.getByRole('button', { name: '+ 記一筆月度開銷' })).toBeHidden();
    await expect(page.getByRole('button', { name: '+ 新增／修改月度開銷' })).toBeHidden();
    await expect(page.getByRole('button', { name: '編輯', exact: true })).toHaveCount(0);

    await expect(page.getByRole('heading', { name: '居家開銷與房貸總覽儀表板' })).toBeVisible();
    await expect(page.getByText('$107,717').first()).toBeVisible(); // 已入帳生活開銷合計 (25237 + 61668 + 20812)
    await expect(page.getByText('$1,043 / 月')).toBeVisible();

    const nav = page.getByRole('navigation', { name: '主要導覽' });

    // 切換至歷年統計與圖表
    await nav.getByRole('link', { name: '歷年統計與圖表' }).click();
    await waitLoaderHidden(page);
    await expect(page.getByRole('heading', { name: '歷年統計與互動圖表' })).toBeVisible();
    await expect(page.getByText('$361,932').first()).toBeVisible(); // 2026 整年含房貸

    // 切換至年度固定支出（檢視模式下應隱藏新增與編輯操作）
    await nav.getByRole('link', { name: '年度固定支出' }).click();
    await waitLoaderHidden(page);
    await expect(page.getByRole('heading', { name: '年度固定支出與月均攤提' })).toBeVisible();
    await expect(page.getByText('$12,511').first()).toBeVisible();
    await expect(page.getByRole('cell', { name: '房屋稅' })).toBeVisible();
    await expect(page.getByRole('button', { name: '+ 新增年度支出項目' })).toBeHidden();
    await expect(page.getByRole('button', { name: '編輯', exact: true })).toHaveCount(0);
  });

  test('切換至編輯模式需通過 AES-256-GCM 密碼驗證，解鎖後可編輯並支援重整持久化與切回檢視模式', async ({
    page,
  }) => {
    await page.goto('/#/ledger');
    await waitLoaderHidden(page);

    // 檢視模式下應可篩選，但隱藏編輯按鈕
    await page.getByLabel('關鍵字搜尋（月份／額外支出說明）').fill('房屋稅');
    await expect(page.getByText('2026/05', { exact: true })).toBeVisible();
    await expect(page.getByText('符合 1 期')).toBeVisible();
    expect(page.url()).toContain('q=');
    await expect(page.getByRole('button', { name: '編輯', exact: true })).toHaveCount(0);

    // 點擊模式開關，先輸入錯誤密碼應無法解鎖
    const modeSwitch = page.getByTestId('edit-mode-switch');
    await modeSwitch.click();
    await expect(page.getByRole('dialog', { name: '開啟編輯模式' })).toBeVisible();

    await page.getByLabel('編輯模式密碼').fill('000000');
    await page.getByRole('button', { name: '確認解鎖編輯模式' }).click();
    await expect(page.getByRole('alert')).toContainText('密碼錯誤');
    await expect(modeSwitch).toHaveAttribute('aria-checked', 'false');

    // 輸入正確密碼 202506 解鎖編輯模式
    await page.getByLabel('編輯模式密碼').fill('202506');
    await page.getByRole('button', { name: '確認解鎖編輯模式' }).click();
    await expect(page.getByRole('dialog', { name: '開啟編輯模式' })).toBeHidden();
    await expect(modeSwitch).toHaveAttribute('aria-checked', 'true');
    await expect(modeSwitch).toContainText('編輯模式');
    await expect(page.getByRole('button', { name: '+ 記一筆月度開銷' })).toBeVisible();

    // 開啟編輯彈窗修改 2026/05 額外支出為 7000 並儲存
    await page.getByRole('button', { name: '編輯', exact: true }).first().click();
    const extraInput = page.getByLabel('額外支出', { exact: true });
    await extraInput.fill('7000');
    await page.getByRole('button', { name: '儲存開銷' }).click();

    // 驗證數值即時更新
    await expect(page.getByText('$7,000').first()).toBeVisible();

    // 切回檢視模式應立即隱藏編輯按鈕
    await modeSwitch.click();
    await expect(modeSwitch).toHaveAttribute('aria-checked', 'false');
    await expect(page.getByRole('button', { name: '編輯', exact: true })).toHaveCount(0);

    // 重新整理後資料保留，且預設保持檢視模式
    await page.reload();
    await waitLoaderHidden(page);
    await expect(page.getByText('$7,000').first()).toBeVisible();
    await expect(page.getByTestId('edit-mode-switch')).toHaveAttribute('aria-checked', 'false');
    await expect(page.getByRole('button', { name: '編輯', exact: true })).toHaveCount(0);
  });
});
