import { describe, expect, it } from 'vitest';
import { BUDGET_BASELINE } from '@/data/baseline';
import { buildYearlySummaryRows, computeAnnualFixedTotals } from '@/utils/budgetStats';
import { computeMonthlyRecord } from '@/utils/mortgage';

describe('試算表基準資料完整性驗證（對齊 收支.xlsx）', () => {
  it('應完整包含 360 期房貸月度紀錄（2025/06 至 2055/05）且主鍵唯一', () => {
    const records = BUDGET_BASELINE.monthlyRecords;
    expect(records).toHaveLength(360);
    expect(records[0]?.id).toBe('2025/06');
    expect(records[records.length - 1]?.id).toBe('2055/05');

    const ids = new Set(records.map((r) => r.id));
    expect(ids.size).toBe(360);
  });

  it('應精確核對 2025、2026、2027 年度彙總金額與原試算表分頁一致', () => {
    const computed = BUDGET_BASELINE.monthlyRecords.map((rec) =>
      computeMonthlyRecord(rec, BUDGET_BASELINE.mortgageConfig),
    );
    const yearly = buildYearlySummaryRows(computed);

    const y2025 = yearly.find((row) => row.year === 2025);
    expect(y2025).toBeDefined();
    expect(y2025?.electricity).toBe(5674);
    expect(y2025?.water).toBe(1245);
    expect(y2025?.gas).toBe(1299);
    expect(y2025?.management).toBe(10416);
    expect(y2025?.telecom).toBe(5927);
    expect(y2025?.extra).toBe(676);
    expect(y2025?.livingTotal).toBe(25237);
    expect(y2025?.mortgageTotal).toBe(175154);
    expect(y2025?.grandTotal).toBe(200391);

    const y2026 = yearly.find((row) => row.year === 2026);
    expect(y2026).toBeDefined();
    expect(y2026?.electricity).toBe(10520);
    expect(y2026?.water).toBe(3394);
    expect(y2026?.gas).toBe(3468);
    expect(y2026?.management).toBe(21456);
    expect(y2026?.telecom).toBe(11988);
    expect(y2026?.extra).toBe(10842);
    expect(y2026?.livingTotal).toBe(61668);
    expect(y2026?.mortgageTotal).toBe(300264);
    expect(y2026?.grandTotal).toBe(361932);

    const y2027 = yearly.find((row) => row.year === 2027);
    expect(y2027).toBeDefined();
    expect(y2027?.management).toBe(20812);
    expect(y2027?.livingTotal).toBe(20812);
    expect(y2027?.mortgageTotal).toBe(224075);
    expect(y2027?.grandTotal).toBe(244887);
  });

  it('應修正原試算表誤加年利率浮點數問題，確保 grandTotal 精確為整數加總', () => {
    const computed = BUDGET_BASELINE.monthlyRecords.map((rec) =>
      computeMonthlyRecord(rec, BUDGET_BASELINE.mortgageConfig),
    );
    for (const rec of computed) {
      expect(Number.isInteger(rec.grandTotal)).toBe(true);
      expect(rec.grandTotal).toBe(rec.livingTotal + rec.mortgageAmount);
    }

    const totalMortgage360 = computed.reduce((sum, rec) => sum + rec.mortgageAmount, 0);
    expect(totalMortgage360).toBe(6411591);
  });

  it('應完整保留「年度支出」10 筆項目且總計與月均金額正確', () => {
    expect(BUDGET_BASELINE.annualFixedExpenses).toHaveLength(10);
    const totals = computeAnnualFixedTotals(BUDGET_BASELINE.annualFixedExpenses);
    expect(totals.totalAnnual).toBe(12511);
    expect(totals.monthlyAverage).toBe(1043);
  });
});
