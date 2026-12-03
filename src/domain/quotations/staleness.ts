/**
 * ใบเสนอราคา "ค้างราคาเก่า" เมื่อราคาขายขั้น ② ถูกอนุมัติใหม่หลังจากที่ใบดึงรายการไป
 * - ใบที่มี snapshotPayload.sourceApprovedAt: เทียบกับเวลาอนุมัติปัจจุบันโดยตรง
 * - ใบเก่าที่ไม่มีค่านี้: ถือว่าค้างถ้ามีการอนุมัติหลังจากสร้างใบ
 */
export function isQuotationPriceStale(params: {
  approvedAt: Date | string | null;
  snapshotPayload: unknown;
  quotationCreatedAt: Date | string;
}): boolean {
  if (!params.approvedAt) return false;
  const approved = new Date(params.approvedAt).getTime();
  const source = getSourceApprovedAt(params.snapshotPayload);
  if (source) return new Date(source).getTime() !== approved;
  return approved > new Date(params.quotationCreatedAt).getTime();
}

export function getSourceApprovedAt(snapshotPayload: unknown): string | undefined {
  const value = (snapshotPayload as { sourceApprovedAt?: unknown } | null | undefined)?.sourceApprovedAt;
  return typeof value === 'string' ? value : undefined;
}
