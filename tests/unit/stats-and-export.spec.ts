import { describe, expect, it } from 'vitest';
import { BUDGET_BASELINE } from '@/data/baseline';
import {
  buildAnnualDueCalendar,
  computeCategoryShares,
  computeSummaryMetrics,
} from '@/utils/budgetStats';
import { generateMonthlyRecordsCsv, parseBackupJson } from '@/utils/exporters';
import { formatCompactCurrency, formatCurrency, formatInterestRate } from '@/utils/formatters';
import { computeMonthlyRecord } from '@/utils/mortgage';

describe('統計彙總、CSV/JSON 匯出匯入與格式化工具測試', () => {
  it('類別佔比加總應等於 100% 且金額排序由高到低', () => {
    const records2026 = BUDGET_BASELINE.monthlyRecords
      .filter((r) => r.year === 2026)
      .map((r) => computeMonthlyRecord(r, BUDGET_BASELINE.mortgageConfig));

    const shares = computeCategoryShares(records2026, false);
    const totalPct = shares.reduce((sum, s) => sum + s.percentage, 0);
    expect(totalPct).toBeCloseTo(1, 5);
    expect(shares[0]?.key).toBe('management');
    expect(shares[0]?.amount).toBe(21456);

    const summary = computeSummaryMetrics(records2026);
    expect(summary.peakLivingRecord?.id).toBe('2026/05');
    expect(summary.peakLivingRecord?.livingTotal).toBe(10558);
  });

  it('年度固定支出 12 個月熱度表應正確聚合 5 月與 11 月高峰', () => {
    const calendar = buildAnnualDueCalendar(BUDGET_BASELINE.annualFixedExpenses);
    expect(calendar).toHaveLength(12);
    const may = calendar.find((b) => b.month === 5);
    const nov = calendar.find((b) => b.month === 11);
    expect(may?.totalAmount).toBe(6315);
    expect(nov?.totalAmount).toBe(1839); // 地價稅 189 + Google AI Plus 1650
  });

  it('CSV 匯出應包含 UTF-8 BOM、12 欄標頭並正確跳脫含逗號與引號之備註', () => {
    const sample = computeMonthlyRecord(
      {
        id: '2026/07',
        year: 2026,
        month: 7,
        electricity: 0,
        water: 612,
        gas: 544,
        management: 1788,
        telecom: 999,
        extra: 2400,
        extraNote: '瓦斯更換開關/軟管費 $2,400',
        mortgageRate: 0.026,
        mortgageOverride: null,
      },
      BUDGET_BASELINE.mortgageConfig,
    );

    const csv = generateMonthlyRecordsCsv([sample]);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    const lines = csv.slice(1).split('\r\n');
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain('年份/月份,電費,水費,瓦斯費,管理費,電信費,額外支出');
    expect(lines[1]).toContain('"瓦斯更換開關/軟管費 $2,400"');
    expect(lines[1]).toContain('2.600%');
    expect(lines[1]).toContain(',25022,31365');
  });

  it('JSON 備份解析應通過合法資料並拒絕毀損資料', () => {
    const validPayload = JSON.stringify({
      version: 1,
      updatedAt: '2026-12-28T00:00:00.000Z',
      mortgageConfig: BUDGET_BASELINE.mortgageConfig,
      annualFixedExpenses: BUDGET_BASELINE.annualFixedExpenses,
      monthlyRecords: BUDGET_BASELINE.monthlyRecords.slice(0, 3),
    });
    const okResult = parseBackupJson(validPayload);
    expect(okResult.ok).toBe(true);
    if (okResult.ok) {
      expect(okResult.data.monthlyRecords).toHaveLength(3);
    }

    const badJson = parseBackupJson('{invalid');
    expect(badJson.ok).toBe(false);

    const missingMortgage = parseBackupJson(JSON.stringify({ monthlyRecords: [] }));
    expect(missingMortgage.ok).toBe(false);
  });

  it('格式化工具應正確處理金額、精簡刻度與空值利率', () => {
    expect(formatCurrency(361932)).toBe('$361,932');
    expect(formatCurrency(-500)).toBe('-$500');
    expect(formatCompactCurrency(35000)).toBe('$3.5萬');
    expect(formatInterestRate(0.02725)).toBe('2.725%');
    expect(formatInterestRate(null)).toBe('未設定');
  });
});
