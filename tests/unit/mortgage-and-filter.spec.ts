import { describe, expect, it } from 'vitest';
import { BUDGET_BASELINE } from '@/data/baseline';
import { createDefaultFilterState, filterAndSortMonthlyRecords } from '@/utils/budgetFilter';
import {
  buildMortgageSensitivityTable,
  calculateMonthlyMortgage,
  computeMonthlyRecord,
  computeMortgageAmortizationSummary,
  getMortgagePeriodIndex,
} from '@/utils/mortgage';

describe('房貸 PMT 試算引擎與多維度篩選行為驗證', () => {
  const config = BUDGET_BASELINE.mortgageConfig;

  it('PMT 計算應精確對齊 Excel =ROUNDUP(PMT(J/12, 360, -6250000), 0)', () => {
    expect(calculateMonthlyMortgage(0.026, config)).toBe(25022);
    expect(calculateMonthlyMortgage(0.02725, config)).toBe(25433);
    expect(calculateMonthlyMortgage(null, config)).toBe(17362);
    expect(calculateMonthlyMortgage(0, config)).toBe(17362);
  });

  it('房貸期數應精確標示 2025/06 為第 1 期、2055/05 為第 360 期、2055/06 為期外 null', () => {
    expect(getMortgagePeriodIndex('2025/05', config)).toBeNull();
    expect(getMortgagePeriodIndex('2025/06', config)).toBe(1);
    expect(getMortgagePeriodIndex('2055/05', config)).toBe(360);
    expect(getMortgagePeriodIndex('2055/06', config)).toBeNull();
  });

  it('升息敏感度表應依指定基準級距（2.475% ~ 2.975%）呈現遞增月付金與正確差額', () => {
    const rows = buildMortgageSensitivityTable(0.026, config);
    expect(rows.map((r) => r.rate)).toEqual([0.02475, 0.026, 0.0264, 0.02725, 0.0285, 0.02975]);
    const baseRow = rows.find((r) => r.diffFromBaseMonthly === 0);
    expect(baseRow?.monthlyPayment).toBe(25022);
    const plusOneStep = rows.find((r) => Math.abs(r.rate - 0.02725) < 1e-6);
    expect(plusOneStep?.monthlyPayment).toBe(25433);
    expect(plusOneStep?.diffFromBaseMonthly).toBe(411);
  });

  it('30 年房貸本金與利息逐期攤銷彙總應滿足總額、已繳與剩餘恆等式', () => {
    const computed = BUDGET_BASELINE.monthlyRecords.map((rec) => computeMonthlyRecord(rec, config));
    const summary = computeMortgageAmortizationSummary(computed, config, 0.0264);

    expect(summary.totalPeriods).toBe(360);
    expect(summary.paidPeriods).toBe(20);
    expect(summary.remainingPeriods).toBe(340);
    expect(summary.totalPrincipal).toBe(6250000);
    expect(summary.paidPrincipal + summary.remainingPrincipal).toBe(summary.totalPrincipal);
    expect(summary.paidInterest + summary.remainingInterest).toBe(summary.totalInterest);
    expect(summary.paidAmount + summary.remainingAmount).toBe(summary.totalAmount);
    expect(summary.paidPrincipal).toBeGreaterThan(0);
    expect(summary.paidInterest).toBeGreaterThan(0);
    expect(summary.remainingInterest).toBeGreaterThan(summary.paidInterest);
  });

  it('應支援依日期區間、支出項目、關鍵字模糊搜尋與金額排序且不修改原陣列', () => {
    const originalSnapshot = JSON.stringify(BUDGET_BASELINE.monthlyRecords);

    // 1. 搜尋「房屋稅」應精準定位 2026/05
    const taxFilter = {
      ...createDefaultFilterState(),
      year: 'all',
      query: '房屋稅',
    };
    const taxResult = filterAndSortMonthlyRecords(
      BUDGET_BASELINE.monthlyRecords,
      config,
      taxFilter,
    );
    expect(taxResult).toHaveLength(1);
    expect(taxResult[0]?.id).toBe('2026/05');
    expect(taxResult[0]?.extra).toBe(6315);

    // 2. 僅篩選「電費」＋ 2026 年，應僅回傳 6 個偶數月（02/04/06/08/10/12）
    const elecFilter = {
      ...createDefaultFilterState(),
      year: '2026',
      categories: ['electricity' as const],
      sortBy: 'date-asc' as const,
    };
    const elecResult = filterAndSortMonthlyRecords(
      BUDGET_BASELINE.monthlyRecords,
      config,
      elecFilter,
    );
    expect(elecResult.map((r) => r.id)).toEqual([
      '2026/02',
      '2026/04',
      '2026/06',
      '2026/08',
      '2026/10',
      '2026/12',
    ]);
    expect(elecResult.reduce((sum, r) => sum + r.selectedTotal, 0)).toBe(10520);

    // 3. 日期區間 fromMonth ~ toMonth + 依生活開銷降冪排序
    const rangeFilter = {
      ...createDefaultFilterState(),
      year: 'all',
      fromMonth: '2026/05',
      toMonth: '2026/07',
      sortBy: 'living-desc' as const,
    };
    const rangeResult = filterAndSortMonthlyRecords(
      BUDGET_BASELINE.monthlyRecords,
      config,
      rangeFilter,
    );
    expect(rangeResult.map((r) => r.id)).toEqual(['2026/05', '2026/06', '2026/07']);

    // 驗證輸入陣列不可變
    expect(JSON.stringify(BUDGET_BASELINE.monthlyRecords)).toBe(originalSnapshot);
  });
});
