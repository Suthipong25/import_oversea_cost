import Decimal from 'decimal.js';

/**
 * ราคาขายจากต้นทุนและ Profit % แบบ Gross Margin (เกณฑ์เดียวกับ MINIMUM GROSS PROFIT 25%)
 * ราคาขาย = ต้นทุน / (1 - %/100) ปัดขึ้น 2 ตำแหน่ง เพื่อไม่ให้ margin ต่ำกว่าที่กรอกเพราะเศษ
 * คืนค่าว่างถ้าข้อมูลใช้ไม่ได้ (ติดลบ หรือ 100% ขึ้นไป)
 */
export function calcSellingFromMargin(cost: Decimal.Value, percentText: string): string {
  const cleaned = percentText.trim().replace(/[+%]/g, '');
  if (!cleaned) return '';
  try {
    const pct = new Decimal(cleaned);
    const base = new Decimal(cost);
    if (!pct.isFinite() || pct.lt(0) || pct.gte(100) || base.lte(0)) return '';
    return base.times(100).dividedBy(new Decimal(100).minus(pct)).toFixed(2, Decimal.ROUND_UP);
  } catch {
    return '';
  }
}
