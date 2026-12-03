import { describe, expect, it } from 'vitest';
import { isQuotationPriceStale } from '@/domain/quotations/staleness';

const created = '2026-12-01T10:00:00.000Z';

describe('isQuotationPriceStale', () => {
  it('is fresh when the version was built from the current approval', () => {
    expect(
      isQuotationPriceStale({ approvedAt: created, snapshotPayload: { sourceApprovedAt: created }, quotationCreatedAt: created })
    ).toBe(false);
  });
  it('is stale after a newer approval', () => {
    expect(
      isQuotationPriceStale({
        approvedAt: '2026-12-02T10:00:00.000Z',
        snapshotPayload: { sourceApprovedAt: created },
        quotationCreatedAt: created,
      })
    ).toBe(true);
  });
  it('falls back to quotation creation time for older records', () => {
    const base = { snapshotPayload: { version: 1 }, quotationCreatedAt: created };
    expect(isQuotationPriceStale({ ...base, approvedAt: '2026-11-30T10:00:00.000Z' })).toBe(false);
    expect(isQuotationPriceStale({ ...base, approvedAt: '2026-12-02T10:00:00.000Z' })).toBe(true);
  });
});
