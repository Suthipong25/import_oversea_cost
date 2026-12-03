import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth/session';
import { fail, ok } from '@/lib/http/response';
import { syncQuotationWithApprovedRate } from '@/modules/quotations/service';

const UuidSchema = z.string().uuid();

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return fail('UNAUTHORIZED', 'Authentication required', 401);

  const { id } = await context.params;
  if (!UuidSchema.safeParse(id).success) {
    return fail('VALIDATION_FAILED', 'Invalid quotation ID', 422);
  }

  try {
    return ok(await syncQuotationWithApprovedRate(user, id));
  } catch (err) {
    if (err instanceof Error) {
      if (err.message === 'FORBIDDEN') return fail('FORBIDDEN', 'Insufficient permissions', 403);
      if (err.message === 'NOT_FOUND') return fail('NOT_FOUND', 'Quotation not found', 404);
      if (err.message === 'QUOTATION_IMMUTABLE') {
        return fail('INVALID_STATE_TRANSITION', 'ใบที่ส่งแล้วแก้ไม่ได้ กรุณาสร้าง Revision ใหม่ก่อน', 409);
      }
      if (err.message === 'SELLING_RATE_NOT_APPROVED') {
        return fail('INVALID_STATE_TRANSITION', 'ราคาขายขั้น ② ยังไม่ได้รับการอนุมัติ', 409);
      }
      if (err.message === 'EMPTY_SELLING_PRICE') {
        return fail('VALIDATION_FAILED', 'ใบราคาขายไม่มีรายการที่ใส่ราคา', 422);
      }
    }
    console.error('Sync quotation price error:', err);
    return fail('INTERNAL_SERVER_ERROR', 'Failed to sync quotation price', 500);
  }
}
