import { sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { fail, ok } from '@/lib/http/response';

/** เปิดสาธารณะ จึงคืนแค่สถานะ ไม่บอกชื่อฐานข้อมูลหรือข้อความ error */
export async function GET() {
  try {
    await db.execute(sql`SELECT 1`);
    return ok({ status: 'connected' });
  } catch (err) {
    console.error('Health check failed:', err);
    return fail('DB_UNAVAILABLE', 'Database unavailable', 503);
  }
}
