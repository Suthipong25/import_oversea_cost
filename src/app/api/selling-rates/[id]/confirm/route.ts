import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth/session';
import { fail, ok } from '@/lib/http/response';
import { confirmSellingRateInternal } from '@/modules/pricing/service';

const UuidSchema = z.string().uuid();

/** ยืนยันราคาขายขั้น ② ให้ผ่านไปขั้น ③ โดยไม่ต้องรออนุมัติ (ใช้ได้เฉพาะโหมดภายในที่ยังไม่เปิด login) */
export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return fail('UNAUTHORIZED', 'Authentication required', 401);

  const { id } = await context.params;
  if (!UuidSchema.safeParse(id).success) {
    return fail('VALIDATION_FAILED', 'Invalid selling rate ID', 422);
  }

  try {
    const updated = await confirmSellingRateInternal(user, id);
    return ok(updated);
  } catch (err) {
    if (err instanceof Error) {
      if (err.message === 'APPROVAL_REQUIRED') {
        return fail('APPROVAL_REQUIRED', 'ระบบเปิด login แล้ว ต้องส่งขออนุมัติและให้ผู้อนุมัติกดอนุมัติ', 403);
      }
      if (err.message === 'FORBIDDEN') return fail('FORBIDDEN', 'Insufficient permissions', 403);
      if (err.message === 'NOT_FOUND') return fail('NOT_FOUND', 'Selling rate not found', 404);
      if (err.message === 'SELLING_RATE_REPLACED') {
        return fail('INVALID_STATE_TRANSITION', 'ใบราคาขายนี้ถูกแทนที่แล้ว กรุณารีเฟรชหน้า', 409);
      }
      if (err.message === 'INVALID_STATE') {
        return fail('INVALID_STATE_TRANSITION', 'ราคาขายนี้ยืนยันแล้ว', 409);
      }
      if (err.message === 'EMPTY_SELLING_PRICE') {
        return fail('VALIDATION_FAILED', 'กรุณากรอกราคาขายอย่างน้อย 1 รายการและกดบันทึกก่อน', 422);
      }
      if (err.message === 'UNCONVERTED_USD_COST') {
        return fail(
          'VALIDATION_FAILED',
          'มีรายการต้นทุนสกุล USD ที่ยังไม่ได้แปลงเป็น THB กรุณากด Apply FX ในขั้น ① หรือกรอกต้นทุน THB ก่อน',
          422
        );
      }
    }
    console.error('Confirm selling rate error:', err);
    return fail('INTERNAL_SERVER_ERROR', 'Failed to confirm selling rate', 500);
  }
}
