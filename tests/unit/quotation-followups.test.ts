import { describe, expect, it } from 'vitest';
import { isPerShipmentCharge, isVolumeFixedCharge } from '@/domain/comparison/scope';
import { calcSellingFromMargin } from '@/domain/pricing/profit';
import { resolveQuotationHeader } from '@/domain/quotations/header';
import { parseTextDeterministically } from '@/lib/ai/extract';
import {
  computeQuotationTotals,
  deriveUnitAndQuantityFromSellingTotal,
} from '@/domain/quotations/payload';
import { groupToPerkinItems } from '@/domain/quotations/perkin-groups';

describe('groupToPerkinItems', () => {
  it('keeps subtotal, VAT and grand total', () => {
    const items = [
      { descriptionEn: 'Sea Freight', quantity: '5', unitPrice: '1000', isTaxable: false },
      { descriptionEn: 'THC', quantity: '1', unitPrice: '500', isTaxable: true },
      { descriptionEn: 'Trucking Fee', quantity: '1', unitPrice: '3500', isTaxable: false },
    ];
    const totals = (list: typeof items) =>
      computeQuotationTotals({ items: list, discountAmount: '0', vatPercent: '7' });
    const before = totals(items);
    const grouped = groupToPerkinItems(items);
    const after = totals(grouped);
    expect(after.vatAmount).toBe(before.vatAmount);
    expect(after.grandTotal).toBe(before.grandTotal);
    expect(grouped).toHaveLength(3);
  });
});

describe('LCL per-shipment charges', () => {
  it('keeps per-B/L and per-job charges fixed only for LCL', () => {
    for (const name of ['Trucking Fee', 'CUSTOMER CLEARANCE', 'Document fee per HAWB', 'BL', 'HANDING FEE (THB 200 / HBL)']) {
      expect(isPerShipmentCharge(name)).toBe(true);
      expect(isVolumeFixedCharge(name, 'TH_Local_Transport', true)).toBe(true);
      expect(isVolumeFixedCharge(name, 'TH_Local_Transport', false)).toBe(false);
    }
  });
  it('still multiplies volume based charges', () => {
    for (const name of ['SEA FREIGHT CHARGE', 'CFS Charge (LCL)', 'Trucking per CBM', 'PORT CHARGES (USD 40 / RT or CBM)']) {
      expect(isVolumeFixedCharge(name, null, true)).toBe(false);
    }
  });
});

describe('LCL charge rules by unit and name', () => {
  it('lets the parsed unit decide first', () => {
    expect(isVolumeFixedCharge('Trucking', null, true, 'PER_CBM')).toBe(false);
    expect(isVolumeFixedCharge('Customer Clearance', null, true, 'PER_RT')).toBe(false);
    expect(isVolumeFixedCharge('Handling', null, true, 'PER_HBL')).toBe(true);
    expect(isVolumeFixedCharge('Trucking', null, true, 'PER_SHIPMENT')).toBe(true);
  });
  it('does not treat freight or terminal service as per job', () => {
    for (const name of ['Ocean Transportation', 'Sea Transport Freight', 'ค่าระวางขนส่งทางเรือ', 'Terminal Service Charge']) {
      expect(isPerShipmentCharge(name)).toBe(false);
    }
  });
  it('recognises Thai per-job names', () => {
    for (const name of ['ค่าพิธีการ', 'ค่าขนส่ง', 'ค่าเอกสาร', 'ค่าบริการ', 'SERVICE CHARGE']) {
      expect(isPerShipmentCharge(name)).toBe(true);
    }
  });
});

describe('calcSellingFromMargin', () => {
  it('treats the percentage as gross margin', () => {
    expect(calcSellingFromMargin('750', '25')).toBe('1000.00');
    expect(calcSellingFromMargin('100', '25')).toBe('133.34');
    expect(calcSellingFromMargin('100', '100')).toBe('');
  });
});

describe('resolveQuotationHeader', () => {
  const live = { customerName: 'New' };
  const snapshotPayload = { header: { customerName: 'Sent' } };
  it('uses the frozen header for locked versions only', () => {
    expect(resolveQuotationHeader(live, { status: 'Superseded', snapshotPayload }).customerName).toBe('Sent');
    expect(resolveQuotationHeader(live, { status: 'Draft', snapshotPayload }).customerName).toBe('New');
  });
});

describe('LCL units read from quote lines', () => {
  const parse = (line: string) => {
    const charge = parseTextDeterministically(line, 35, 5).charges[0]!;
    return {
      unit: charge.chargeUnit,
      fixed: isVolumeFixedCharge(charge.rawChargeName, charge.categoryHint, true, charge.chargeUnit),
    };
  };

  it('multiplies volume rates written in Thai or short forms', () => {
    for (const line of [
      'ค่าขนส่ง: THB 500 / คิว',
      'ค่าขนส่ง: THB 500 ต่อคิว',
      'Trucking: THB 500 per cu.m.',
      'Trucking: THB 500 per cubic meters',
      'Trucking: THB 500 per CBMs',
      'Trucking: THB 500/CBM',
      'Trucking: THB 500 per CBM, per shipment min 1',
      'PORT CHARGES: USD 40 / RT or CBM',
      'Handling: USD 10 W/M',
    ]) {
      expect(parse(line).fixed, line).toBe(false);
    }
  });

  it('keeps per-B/L and per-job rates fixed', () => {
    for (const line of [
      'Handling: THB 200 / B/L',
      'Handling: THB 200 ต่อ B/L',
      'Handling: THB 200 per shipment',
      'Handling: THB 200 per shipments',
      'Transport from sea port to factory: THB 3500',
      'Handling: THB 200 ต่อชิปเมนท์',
      'Handling: THB 200 each B/L',
      'Handling: THB 200 per bill',
      'Freight Forwarder Service Charge: THB 1000',
      'Document Fee: THB 1500 per shipment (5 CBM)',
    ]) {
      expect(parse(line).fixed, line).toBe(true);
    }
  });

  it('keeps documents and customs fixed even when the name mentions sea freight', () => {
    for (const name of ['Sea Freight Documentation Fee', 'Ocean Customs Clearance', 'ค่าเอกสารทางเรือ']) {
      expect(isPerShipmentCharge(name), name).toBe(true);
    }
    for (const name of ['Ocean Freight Service Charge', 'ค่าขนส่งทางทะเล', 'Trucking per cu.m.']) {
      expect(isPerShipmentCharge(name), name).toBe(false);
    }
  });
});

describe('deriveUnitAndQuantityFromSellingTotal', () => {
  it('keeps quantity when 4-decimal unit price round-trips exactly to approved total', () => {
    const res = deriveUnitAndQuantityFromSellingTotal('1000.00', '3.00');
    expect(res.quantity).toBe('3.00');
    expect(res.unitPrice).toBe('333.3333');
    const totals = computeQuotationTotals({
      items: [{ quantity: res.quantity, unitPrice: res.unitPrice, isTaxable: false }],
    });
    expect(totals.subtotal).toBe('1000.0000');
  });

  it('falls back to qty 1.00 when 4-decimal unit price cannot round-trip without cent drift', () => {
    const res = deriveUnitAndQuantityFromSellingTotal('100.00', '300.00');
    expect(res.quantity).toBe('1.00');
    expect(res.unitPrice).toBe('100.0000');
    const totals = computeQuotationTotals({
      items: [{ quantity: res.quantity, unitPrice: res.unitPrice, isTaxable: false }],
    });
    expect(totals.subtotal).toBe('100.0000');
  });
});
