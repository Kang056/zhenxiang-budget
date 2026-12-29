import { expect, test } from '@playwright/test';

async function waitLoaderHidden(page: import('@playwright/test').Page): Promise<void> {
  await expect(page.getByTestId('route-loader')).toBeHidden({ timeout: 5000 });
}

/** 模擬無法讀取線上試算表（安全降級至基準或本機資料，且不觸發瀏覽器 HTTP 錯誤日誌） */
async function mockSheetFallback(page: import('@playwright/test').Page): Promise<void> {
  await page.route('https://docs.google.com/spreadsheets/**', async (route) => {
    const url = new URL(route.request().url());
    const tqx = url.searchParams.get('tqx') ?? '';
    const cbMatch = /responseHandler:([a-zA-Z0-9_]+)/.exec(tqx);
    if (cbMatch) {
      await route.fulfill({
        status: 200,
        contentType: 'application/javascript; charset=utf-8',
        body: `${cbMatch[1]}({"status":"error","errors":[{"message":"offline-fallback"}]});`,
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'text/html; charset=utf-8',
      body: '<html><body>offline-fallback</body></html>',
    });
  });
}

test.describe('振翔富琚支出總覽端到端驗收', () => {
  test('每次載入頁面應自動從原始 Google Sheets 試算表同步最新數據並支援手動重新同步', async ({
    page,
  }) => {
    const runtimeErrors: string[] = [];
    page.on('pageerror', (err) => runtimeErrors.push(err.message));

    let syncRound = 1;
    await page.route('https://docs.google.com/spreadsheets/**', async (route) => {
      const url = new URL(route.request().url());
      const sheetName = url.searchParams.get('sheet');
      if (sheetName === '總表') {
        const extraAmount = syncRound === 1 ? '$8,888' : '$9,999';
        await route.fulfill({
          status: 200,
          contentType: 'text/csv; charset=utf-8',
          body: [
            '年份/月份,電費,水費,瓦斯費,管理費,電信費,額外支出,單月合計,額外支出說明,年利率,房貸,單月含房貸合計',
            `2025/06,"$1,000","$0","$0","$1,488","$0","${extraAmount}","$11,376","試算表即時同步測試","2.60%","$25,022","$36,398"`,
          ].join('\n'),
        });
        return;
      }

      await route.fulfill({
        status: 200,
        contentType: 'text/csv; charset=utf-8',
        body: [
          '類別,項目,年繳金額,繳費月份,月平均金額 (年繳金額/12)',
          '稅,房屋稅,"$7,200",5月,"$600"',
        ].join('\n'),
      });
    });

    await page.goto('/');
    await waitLoaderHidden(page);

    // 應自動同步並更新為試算表最新數據（1000 + 1488 + 8888 = 11376，年度月均 7200/12 = 600）
    await expect(page.getByTestId('data-source-badge')).toContainText('試算表即時同步');
    await expect(page.getByText('$11,376').first()).toBeVisible();
    await expect(page.getByText('$600 / 月')).toBeVisible();

    // 手動點擊「同步試算表」可再次拉取最新異動（1000 + 1488 + 9999 = 12487）
    syncRound = 2;
    await page.getByTestId('sync-sheet-button').click();
    await expect(page.getByText('$12,487').first()).toBeVisible();

    expect(runtimeErrors).toEqual([]);
  });

  test('當 fetch CSV 遇跨來源阻擋時，應自動切換 JSONP 通道並成功同步總表資料', async ({ page }) => {
    const runtimeErrors: string[] = [];
    page.on('pageerror', (err) => runtimeErrors.push(err.message));

    await page.route('https://docs.google.com/spreadsheets/**', async (route) => {
      const url = new URL(route.request().url());
      const tqx = url.searchParams.get('tqx') ?? '';
      const sheetName = url.searchParams.get('sheet');
      const cbMatch = /responseHandler:([a-zA-Z0-9_]+)/.exec(tqx);

      // 模擬 fetch CSV 失敗，僅 JSONP 通道回應「總表」資料（同時模擬年度支出失敗不阻塞）
      if (!cbMatch) {
        await route.fulfill({
          status: 200,
          contentType: 'text/html; charset=utf-8',
          body: '<html>cors-or-html-fallback</html>',
        });
        return;
      }

      if (sheetName === '總表') {
        const gvizPayload = {
          status: 'ok',
          table: {
            cols: [
              { label: '年份/月份' },
              { label: '電費' },
              { label: '水費' },
              { label: '瓦斯費' },
              { label: '管理費' },
              { label: '電信費' },
              { label: '額外支出' },
              { label: '額外支出說明' },
              { label: '年利率' },
              { label: '房貸' },
            ],
            rows: [
              {
                c: [
                  { v: 'Date(2025,5,1)' },
                  { v: 2000 },
                  { v: 300 },
                  { v: 200 },
                  { v: 1488 },
                  { v: 999 },
                  { v: 500 },
                  { v: 'JSONP 同步驗證' },
                  { v: 0.026 },
                  { v: 25022 },
                ],
              },
            ],
          },
        };
        await route.fulfill({
          status: 200,
          contentType: 'application/javascript; charset=utf-8',
          body: `${cbMatch[1]}(${JSON.stringify(gvizPayload)});`,
        });
        return;
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/javascript; charset=utf-8',
        body: `${cbMatch[1]}({"status":"error","errors":[{"message":"annual-optional"}]});`,
      });
    });

    await page.goto('/');
    await waitLoaderHidden(page);

    // 2000 + 300 + 200 + 1488 + 999 + 500 = 5487
    await expect(page.getByTestId('data-source-badge')).toContainText('試算表即時同步');
    await expect(page.getByText('$5,487').first()).toBeVisible();
    expect(runtimeErrors).toEqual([]);
  });

  test('預設應為檢視模式並隱藏編輯功能，且可正常瀏覽四大頁面與 KPI', async ({ page }) => {
    const runtimeErrors: string[] = [];
    page.on('pageerror', (err) => runtimeErrors.push(err.message));
    await mockSheetFallback(page);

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

    // 驗證月度開銷堆疊長條圖 hover 時於長條旁顯示浮動明細視窗（非固定頂端列）
    const stackedChart = page.getByRole('img', { name: '月度開銷堆疊長條圖' });
    const tooltip = page.getByTestId('stacked-bar-tooltip');
    await expect(tooltip).toBeHidden();

    const bar202512 = stackedChart.getByLabel('2025/12 合計 $4,414');
    await bar202512.hover();
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText('2025/12');
    await expect(tooltip).toContainText('合計 $4,414');
    await expect(tooltip).toContainText('電費');
    await expect(tooltip).toContainText('$1,927');

    // 驗證浮動視窗位於圖表範圍內且貼近長條右側
    const chartBox = await stackedChart.boundingBox();
    const barBox = await bar202512.boundingBox();
    const tooltipBox = await tooltip.boundingBox();
    expect(chartBox).not.toBeNull();
    expect(barBox).not.toBeNull();
    expect(tooltipBox).not.toBeNull();
    if (chartBox && barBox && tooltipBox) {
      expect(tooltipBox.x).toBeGreaterThanOrEqual(barBox.x + barBox.width);
      expect(tooltipBox.y).toBeGreaterThanOrEqual(chartBox.y);
      expect(tooltipBox.x + tooltipBox.width).toBeLessThanOrEqual(chartBox.x + chartBox.width + 2);
    }

    // 驗證最右側長條（2027/01）自動翻轉至左側且不超出圖表右界
    const bar202701 = stackedChart.getByLabel('2027/01 合計 $20,812');
    await bar202701.hover();
    await expect(tooltip).toContainText('2027/01');
    const rightBarBox = await bar202701.boundingBox();
    const flippedTooltipBox = await tooltip.boundingBox();
    if (chartBox && rightBarBox && flippedTooltipBox) {
      expect(flippedTooltipBox.x + flippedTooltipBox.width).toBeLessThanOrEqual(rightBarBox.x);
      expect(flippedTooltipBox.x).toBeGreaterThanOrEqual(chartBox.x - 2);
    }

    // 滑鼠移開長條後浮動視窗應隱藏
    await page.getByRole('heading', { name: '居家開銷與房貸總覽儀表板' }).hover();
    await expect(tooltip).toBeHidden();

    // 驗證圓環圖 hover 時於旁邊顯示浮動明細視窗
    const donutTooltip = page.getByTestId('donut-chart-tooltip');
    await expect(donutTooltip).toBeHidden();
    await page.locator('li', { hasText: '管理費' }).first().hover();
    await expect(donutTooltip).toBeVisible();
    await expect(donutTooltip).toContainText('管理費');
    await page.getByRole('heading', { name: '居家開銷與房貸總覽儀表板' }).hover();
    await expect(donutTooltip).toBeHidden();

    const nav = page.getByRole('navigation', { name: '主要導覽' });

    // 年度固定支出頁籤應已移除
    await expect(nav.getByRole('link', { name: '年度固定支出' })).toHaveCount(0);

    // 切換至歷年統計與圖表並驗證歷年比較圖與趨勢折線圖懸浮視窗
    await nav.getByRole('link', { name: '歷年統計與圖表' }).click();
    await waitLoaderHidden(page);
    await expect(page.getByRole('heading', { name: '歷年統計與互動圖表' })).toBeVisible();
    await expect(page.getByText('$361,932').first()).toBeVisible(); // 2026 整年含房貸

    const yearlyChart = page.getByRole('img', { name: '歷年年度開銷堆疊比較圖' });
    const yearlyTooltip = page.getByTestId('yearly-bar-tooltip');
    await expect(yearlyTooltip).toBeHidden();
    await yearlyChart.getByLabel('2026 年合計 $61,668').hover();
    await expect(yearlyTooltip).toBeVisible();
    await expect(yearlyTooltip).toContainText('2026 年');
    await expect(yearlyTooltip).toContainText('$361,932');

    const trendChart = page.getByRole('img', { name: '生活開銷單月波動趨勢圖' });
    const trendTooltip = page.getByTestId('trend-line-tooltip');
    await expect(trendTooltip).toBeHidden();
    const trendTarget = trendChart.getByLabel('2026/05 $10,558');
    await trendTarget.scrollIntoViewIfNeeded();
    await page.waitForTimeout(700);
    await trendTarget.hover();
    await expect(trendTooltip).toBeVisible();
    await expect(trendTooltip).toContainText('2026/05');
    await expect(trendTooltip).toContainText('$10,558');

    expect(runtimeErrors).toEqual([]);
  });

  test('切換至編輯模式需通過 AES-256-GCM 密碼驗證，解鎖後可順利編輯月度開銷、房貸利率與年度固定支出並持久化', async ({
    page,
  }) => {
    const runtimeErrors: string[] = [];
    page.on('pageerror', (err) => runtimeErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        runtimeErrors.push(msg.text());
      }
    });
    await mockSheetFallback(page);

    await page.goto('/#/ledger');
    await waitLoaderHidden(page);

    // 檢視模式下應可篩選，但隱藏編輯按鈕
    await page.getByLabel('關鍵字搜尋（月份／額外支出說明）').fill('房屋稅');
    await expect(page.getByText('2026/05', { exact: true })).toBeVisible();
    await expect(page.getByText('符合 1 期')).toBeVisible();
    expect(page.url()).toContain('q=');
    await expect(page.getByRole('button', { name: '編輯', exact: true })).toHaveCount(0);

    // 點擊 2026/05 月份資料列可展開當月支出圖表，再次點擊收合
    await expect(page.getByTestId('ledger-month-chart-row')).toBeHidden();
    await page.getByText('2026/05', { exact: true }).click();
    await expect(page.getByTestId('ledger-month-chart-row')).toBeVisible();
    await expect(page.getByTestId('ledger-month-chart-row')).toContainText(
      '2026/05 當月支出結構圖表',
    );
    await page.getByRole('button', { name: '收合圖表 ✕' }).click();
    await expect(page.getByTestId('ledger-month-chart-row')).toBeHidden();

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

    // 1. 編輯 2026/05：修改額外支出為 7000、清空電費、修改房貸年利率為 2.61%（含任意小數）並儲存
    await page.getByRole('button', { name: '編輯', exact: true }).first().click();
    await page.locator('#edit-electricity').fill('');
    await page.getByLabel('額外支出', { exact: true }).fill('7000');
    await page.locator('#edit-rate').fill('2.61');
    await page.getByRole('button', { name: '儲存開銷' }).click();
    await expect(page.getByRole('dialog')).toBeHidden();

    // 驗證金額與利率即時更新
    await expect(page.getByText('$7,000').first()).toBeVisible();
    await expect(page.getByText('2.610%').first()).toBeVisible();

    // 2. 測試頂部「+ 記一筆月度開銷」彈窗可載入既有月份並成功儲存
    await page.getByRole('button', { name: '+ 記一筆月度開銷' }).click();
    await expect(page.getByRole('dialog', { name: '新增／更新月度開銷紀錄' })).toBeVisible();
    await page.locator('#edit-year').fill('2026');
    await page.locator('#edit-month').selectOption('5');
    await page.getByRole('button', { name: '載入 2026/05 既有數值' }).click();
    await expect(page.getByLabel('額外支出', { exact: true })).toHaveValue('7000');
    await page.locator('#edit-rate').fill('2.65');
    await page.getByRole('button', { name: '儲存開銷' }).click();
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(page.getByText('2.650%').first()).toBeVisible();

    // 3. 切回檢視模式應立即隱藏編輯按鈕
    await modeSwitch.click();
    await expect(modeSwitch).toHaveAttribute('aria-checked', 'false');
    await expect(page.getByRole('button', { name: '編輯', exact: true })).toHaveCount(0);

    // 4. 返回帳本並重新整理，驗證資料保留且預設恢復檢視模式
    await page.goto('/#/ledger?q=%E6%88%BF%E5%B1%8B%E7%A8%85');
    await page.reload();
    await waitLoaderHidden(page);
    await expect(page.getByText('$7,000').first()).toBeVisible();
    await expect(page.getByText('2.650%').first()).toBeVisible();
    await expect(page.getByTestId('edit-mode-switch')).toHaveAttribute('aria-checked', 'false');
    await expect(page.getByRole('button', { name: '編輯', exact: true })).toHaveCount(0);

    // 全程不得有任何執行期錯誤或 console error
    expect(runtimeErrors).toEqual([]);
  });

  test('手機版視窗下表格應可水平拖曳、滑動時表頭固定於頁首下方且展開圖表不超出畫面', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await mockSheetFallback(page);
    await page.goto('/#/ledger');
    await waitLoaderHidden(page);

    // 1. 驗證表格可水平拖曳查看右方欄位（不限制表格高度）
    const scrollInfo = await page.evaluate(() => {
      const table = document.querySelector('table');
      const wrapper = table?.parentElement;
      if (!wrapper) return null;
      wrapper.scrollLeft = 240;
      return {
        scrollWidth: wrapper.scrollWidth,
        clientWidth: wrapper.clientWidth,
        scrollLeft: wrapper.scrollLeft,
      };
    });
    expect(scrollInfo).not.toBeNull();
    if (scrollInfo) {
      expect(scrollInfo.scrollWidth).toBeGreaterThan(scrollInfo.clientWidth);
      expect(scrollInfo.scrollLeft).toBeGreaterThan(0);
    }

    // 重置水平捲動並往下捲動至表格中段，驗證表頭仍固定於頁首正下方不消失
    await page.evaluate(() => {
      const table = document.querySelector('table');
      if (table?.parentElement) table.parentElement.scrollLeft = 0;
      if (table) {
        const tableDocTop = table.getBoundingClientRect().top + window.scrollY;
        window.scrollTo(0, tableDocTop + 180);
      }
    });
    await page.waitForTimeout(150);

    await expect
      .poll(async () => {
        return page.evaluate(() => {
          const header = document.querySelector('header');
          const thead = document.querySelector('table thead');
          if (!header || !thead) return 999;
          return Math.abs(
            thead.getBoundingClientRect().top - header.getBoundingClientRect().bottom,
          );
        });
      })
      .toBeLessThanOrEqual(4);

    // 2. 點擊月份展開當月支出圖表，驗證圖表卡片完整顯示於手機 390px 畫面內
    await page.evaluate(() => window.scrollTo(0, 400));
    await page.getByText('2026/11', { exact: true }).click();
    const chartCard = page.getByTestId('ledger-month-chart-row').locator('div').first();
    await expect(chartCard).toBeVisible();
    const cardBox = await chartCard.boundingBox();
    expect(cardBox).not.toBeNull();
    if (cardBox) {
      expect(cardBox.x).toBeGreaterThanOrEqual(0);
      expect(cardBox.x + cardBox.width).toBeLessThanOrEqual(392);
    }
  });
});
