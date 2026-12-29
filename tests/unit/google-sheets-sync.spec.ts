import { describe, expect, it } from 'vitest';
import { BUDGET_BASELINE } from '@/data/baseline';
import {
  buildGoogleSheetCsvUrl,
  extractSpreadsheetId,
  parseAnnualExpensesFromCsv,
  parseCsvRows,
  parseMonthlyRecordsFromCsv,
} from '@/utils/googleSheets';

describe('Google Sheets CSV 解析與同步工具驗證', () => {
  it('應正確擷取 Spreadsheet ID 並組合 gviz CSV 匯出網址', () => {
    const id = extractSpreadsheetId(BUDGET_BASELINE.sourceSheetUrl);
    expect(id).toBe('1kPFKbZQ7WKFCEnho_jM05oJlLbdQ1ChE');
    expect(extractSpreadsheetId('https://example.com/not-a-sheet')).toBeNull();

    const url = buildGoogleSheetCsvUrl('1kPFKbZQ7WKFCEnho_jM05oJlLbdQ1ChE', '總表', 123456);
    expect(url).toContain('tqx=out%3Acsv');
    expect(url).toContain('sheet=%E7%B8%BD%E8%A1%A8');
    expect(url).toContain('_=123456');
  });

  it('應正確解析含 UTF-8 BOM、雙引號千分位金額與跳脫字元的 CSV', () => {
    const csv =
      '\uFEFF"年份/月份","電費","額外支出說明"\r\n"2025/07","$1,376","光世代 ""設定"" 費, $500"\r\n';
    const rows = parseCsvRows(csv);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toEqual(['年份/月份', '電費', '額外支出說明']);
    expect(rows[1]).toEqual(['2025/07', '$1,376', '光世代 "設定" 費, $500']);
  });

  it('應將「總表」CSV 正確轉換為月度紀錄，含備註 0 過濾與房貸覆寫偵測', () => {
    const csv = [
      '年份/月份,電費,水費,瓦斯費,管理費,電信費,額外支出,單月合計,額外支出說明,年利率,房貸,單月含房貸合計',
      '2025/06,"$0","$0","$0","$1,488","$0","$0","$1,488","0","2.60%","$25,022","$26,510"',
      '2025/07,"$0","$151","$296","$1,488","$932","$500","$3,367","光世代裝機設定費 $500","2.60%","$25,022","$28,389"',
      '2027/02,"$0","$0","$0","$0","$0","$0","$0","0","","$25,433","$25,433"',
      '2027/03,"$0","$0","$0","$0","$0","$0","$0","0","","$17,362","$17,362"',
      '總計,"$0","$151","$296","$2,976","$932","$500","$4,855","","","$92,839","$97,694"',
    ].join('\n');

    const records = parseMonthlyRecordsFromCsv(csv, BUDGET_BASELINE.mortgageConfig);
    expect(records).toHaveLength(4);

    const rec202506 = records[0];
    expect(rec202506?.id).toBe('2025/06');
    expect(rec202506?.management).toBe(1488);
    expect(rec202506?.extraNote).toBe('');
    expect(rec202506?.mortgageRate).toBe(0.026);
    expect(rec202506?.mortgageOverride).toBeNull();

    const rec202507 = records[1];
    expect(rec202507?.extra).toBe(500);
    expect(rec202507?.extraNote).toBe('光世代裝機設定費 $500');

    // 2027/02 利率未填但房貸欄為 $25,433（不同於無息基準 $17,362），應保留 mortgageOverride
    const rec202702 = records[2];
    expect(rec202702?.mortgageRate).toBeNull();
    expect(rec202702?.mortgageOverride).toBe(25433);

    // 2027/03 利率未填且房貸欄等於無息基準 $17,362，不需覆寫
    const rec202703 = records[3];
    expect(rec202703?.mortgageRate).toBeNull();
    expect(rec202703?.mortgageOverride).toBeNull();
  });

  it('應將「年度支出」CSV 正確轉換為年度固定支出清單並略過總計列', () => {
    const csv = [
      '類別,項目,年繳金額,繳費月份,月平均金額 (年繳金額/12)',
      '稅,房屋稅,"$6,315",5月,"$526"',
      '保險,地震/火險,"$1,938",6月,"$162"',
      'AI,Google AI Plus (400 GB),"$1,650",11月,"$138"',
      ',總計,"$9,903",,"$825"',
    ].join('\n');

    const items = parseAnnualExpensesFromCsv(csv);
    expect(items).toHaveLength(3);
    expect(items[0]).toMatchObject({
      id: 'annual-01',
      category: '稅',
      name: '房屋稅',
      annualAmount: 6315,
      dueMonth: 5,
    });
    expect(items[1]).toMatchObject({
      id: 'annual-02',
      category: '保險',
      name: '地震/火險',
      annualAmount: 1938,
      dueMonth: 6,
    });
    expect(items[2]).toMatchObject({
      id: 'annual-03',
      category: 'AI',
      name: 'Google AI Plus (400 GB)',
      annualAmount: 1650,
      dueMonth: 11,
    });
  });
});
