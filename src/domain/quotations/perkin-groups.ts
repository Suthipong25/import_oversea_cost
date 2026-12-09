import Decimal from 'decimal.js';

export interface PerkinSourceItem {
  descriptionEn: string;
  quantity: string;
  unitPrice: string;
  isTaxable: boolean;
}

export interface PerkinGroupItem {
  descriptionEn: string;
  descriptionTh: string;
  quantity: string;
  chargeUnitText: string;
  unitPrice: string;
  isTaxable: boolean;
}

const GROUPS = [
  { key: 'freight', en: 'Freight Charge & Local Charge', th: 'ค่าระวางเรือและค่าใช้จ่ายหน้าท่า' },
  { key: 'clearance', en: 'Import Clearance', th: 'ค่าพิธีการศุลกากรนำเข้า' },
  { key: 'handling', en: 'Handling Charge', th: 'ค่าบริการดำเนินการ' },
  { key: 'truck', en: 'Truck cost', th: 'ค่าขนส่งในประเทศ' },
] as const;

function groupKey(description: string): (typeof GROUPS)[number]['key'] {
  const name = description.toUpperCase();
  if (/CLEARANCE|CUSTOMS|EDI/.test(name)) return 'clearance';
  if (/TRANSPORT|TRUCK|DELIVERY/.test(name)) return 'truck';
  if (/HANDLING|SERVICE CHARGE/.test(name)) return 'handling';
  return 'freight';
}

/**
 * รวมรายการเป็นหมวดตามฟอร์ม Perkin โดยไม่เปลี่ยนสถานะ VAT ของรายการเดิม:
 * หมวดที่มีทั้งรายการคิดและไม่คิด VAT จะแยกเป็น 2 บรรทัด ยอดรวมและ VAT จึงเท่าเดิม
 */
export function groupToPerkinItems(items: PerkinSourceItem[]): PerkinGroupItem[] {
  const result: PerkinGroupItem[] = [];
  for (const group of GROUPS) {
    const inGroup = items.filter((it) => groupKey(it.descriptionEn) === group.key);
    const parts = [true, false].map((isTaxable) => ({
      isTaxable,
      total: inGroup
        .filter((it) => it.isTaxable === isTaxable)
        .reduce(
          (sum, it) =>
            sum.plus(
              new Decimal(Number(it.quantity) || 1)
                .times(Number(String(it.unitPrice).replace(/,/g, '')) || 0)
                .toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
            ),
          new Decimal(0)
        ),
    }));
    const used = parts.filter((p) => p.total.gt(0));
    for (const part of used) {
      const suffix = used.length > 1 && !part.isTaxable ? ' (Non-VAT)' : '';
      result.push({
        descriptionEn: group.en + suffix,
        descriptionTh: group.th + (suffix ? ' (ไม่มี VAT)' : ''),
        quantity: '1',
        chargeUnitText: '1',
        unitPrice: part.total.toFixed(2),
        isTaxable: part.isTaxable,
      });
    }
  }
  return result;
}
