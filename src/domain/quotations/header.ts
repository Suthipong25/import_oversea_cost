const HEADER_KEYS = [
  'customerName',
  'customerContact',
  'customerEmail',
  'customerPhone',
  'customerAddress',
  'polPortCode',
  'podPortCode',
  'containerSummary',
  'commodityDescription',
  'transitTimeText',
  'freeTimeText',
  'serviceType',
  'paymentTerms',
  'validUntil',
  'termsAndConditions',
  'remarks',
  'documentMeta',
] as const;

export type QuotationHeaderKey = (typeof HEADER_KEYS)[number];

/** เก็บสำเนาหัวใบ ณ เวลาที่เวอร์ชันถูกส่งหรือถูกแทนที่ */
export function pickQuotationHeader<T extends Record<QuotationHeaderKey, unknown>>(quotation: T) {
  return Object.fromEntries(HEADER_KEYS.map((k) => [k, quotation[k]])) as Pick<T, QuotationHeaderKey>;
}

export function getFrozenHeader(snapshotPayload: unknown): Record<string, unknown> | undefined {
  const header = (snapshotPayload as { header?: unknown } | null | undefined)?.header;
  return header && typeof header === 'object' ? (header as Record<string, unknown>) : undefined;
}

/** ร่างใช้หัวใบปัจจุบัน เวอร์ชันที่ล็อกแล้วใช้สำเนาของตัวเอง (ถ้ามี) */
export function resolveQuotationHeader<T extends object>(
  quotation: T,
  version: { status: string; snapshotPayload: unknown }
): T {
  if (version.status === 'Draft') return quotation;
  return { ...quotation, ...(getFrozenHeader(version.snapshotPayload) as Partial<T> | undefined) };
}
