import { pushToast } from './toast-store';

/** ข้อความแจ้งเตือนเมื่อทำรายการสำเร็จ แยกตาม method + path (ตัวแรกที่ตรงชนะ) */
const SUCCESS_MESSAGES: Array<{ method: string; path: RegExp; message: string }> = [
  { method: 'POST', path: /^\/api\/shipments$/, message: 'สร้างงานใหม่แล้ว' },
  { method: 'DELETE', path: /^\/api\/shipments\/[^/]+$/, message: 'ลบงานแล้ว' },
  { method: 'POST', path: /^\/api\/shipments\/[^/]+\/rates$/, message: 'เพิ่มใบราคา Agent แล้ว' },
  { method: 'POST', path: /^\/api\/shipments\/[^/]+\/comparison\/select$/, message: 'เลือก Agent แล้ว' },
  { method: 'POST', path: /^\/api\/suppliers$/, message: 'เพิ่ม Agent แล้ว' },
  { method: 'PATCH', path: /^\/api\/suppliers\/[^/]+$/, message: 'แก้ไขข้อมูล Agent แล้ว' },
  { method: 'DELETE', path: /^\/api\/suppliers\/[^/]+$/, message: 'ลบ Agent แล้ว' },
  { method: 'POST', path: /^\/api\/agent-costs$/, message: 'เพิ่มใบราคา Agent แล้ว' },
  { method: 'POST', path: /^\/api\/agent-costs\/compare$/, message: 'สร้างงานเปรียบเทียบแล้ว' },
  { method: 'PATCH', path: /^\/api\/agent-costs\/[^/]+$/, message: 'แก้ไขข้อมูลใบราคาแล้ว' },
  { method: 'DELETE', path: /^\/api\/rates\/[^/]+$/, message: 'ลบใบราคา Agent แล้ว' },
  { method: 'PUT', path: /^\/api\/rates\/[^/]+\/charges$/, message: 'บันทึกรายการค่าใช้จ่ายแล้ว' },
  { method: 'PATCH', path: /^\/api\/rates\/[^/]+\/charges$/, message: 'บันทึกรายการค่าใช้จ่ายแล้ว' },
  { method: 'POST', path: /^\/api\/rates\/[^/]+\/verify$/, message: 'ยืนยันความถูกต้องของราคาแล้ว' },
  { method: 'POST', path: /^\/api\/rates\/[^/]+\/apply-fx$/, message: 'แปลงอัตราแลกเปลี่ยนแล้ว' },
  { method: 'PATCH', path: /^\/api\/rates\/[^/]+\/map-charge$/, message: 'จับคู่หัวข้อค่าใช้จ่ายแล้ว' },
  { method: 'POST', path: /^\/api\/catalog$/, message: 'เพิ่มหัวข้อค่าใช้จ่ายแล้ว' },
  { method: 'PATCH', path: /^\/api\/catalog\/[^/]+$/, message: 'แก้ไขหัวข้อค่าใช้จ่ายแล้ว' },
  { method: 'DELETE', path: /^\/api\/catalog\/[^/]+$/, message: 'ลบหัวข้อค่าใช้จ่ายแล้ว' },
  { method: 'PUT', path: /^\/api\/selling-rates\/[^/]+$/, message: 'บันทึกราคาขายแล้ว' },
  { method: 'POST', path: /^\/api\/selling-rates\/[^/]+\/request-approval$/, message: 'ส่งขออนุมัติราคาขายแล้ว' },
  { method: 'POST', path: /^\/api\/selling-rates\/[^/]+\/confirm$/, message: 'ยืนยันราคาขายแล้ว' },
  { method: 'POST', path: /^\/api\/selling-rates\/[^/]+\/approve$/, message: 'อนุมัติราคาขายแล้ว' },
  { method: 'POST', path: /^\/api\/selling-rates\/[^/]+\/return$/, message: 'ส่งกลับให้แก้ไขแล้ว' },
  { method: 'PUT', path: /^\/api\/quotations\/[^/]+$/, message: 'บันทึกใบเสนอราคาแล้ว' },
  { method: 'POST', path: /^\/api\/quotations\/[^/]+\/send$/, message: 'บันทึกการส่งใบเสนอราคาแล้ว' },
  { method: 'POST', path: /^\/api\/quotations\/[^/]+\/sync-price$/, message: 'ดึงราคาที่อนุมัติล่าสุดแล้ว' },
  { method: 'POST', path: /^\/api\/quotations\/[^/]+\/revisions$/, message: 'สร้างเวอร์ชันใหม่แล้ว' },
];

const FALLBACK_MESSAGES: Record<string, string> = {
  POST: 'เพิ่มข้อมูลแล้ว',
  PUT: 'บันทึกการแก้ไขแล้ว',
  PATCH: 'บันทึกการแก้ไขแล้ว',
  DELETE: 'ลบข้อมูลแล้ว',
};

export function successMessageFor(method: string, path: string): string | null {
  const hit = SUCCESS_MESSAGES.find((m) => m.method === method && m.path.test(path));
  return hit?.message ?? FALLBACK_MESSAGES[method] ?? null;
}

function resolvePath(input: RequestInfo | URL): string | null {
  try {
    const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const url = new URL(raw, window.location.origin);
    if (url.origin !== window.location.origin || !url.pathname.startsWith('/api/')) return null;
    return url.pathname;
  } catch {
    return null;
  }
}

/**
 * fetch ที่แจ้งเตือนผลการ เพิ่ม/แก้ไข/ลบ อัตโนมัติ (เฉพาะ POST/PUT/PATCH/DELETE ไปยัง /api ของระบบเอง)
 * คืน Response เดิมให้โค้ดที่เรียกใช้จัดการต่อได้ตามปกติ
 */
export async function apiFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
  options?: { silent?: boolean; successMessage?: string }
): Promise<Response> {
  const method = (init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase();
  const path = method === 'GET' || method === 'HEAD' || options?.silent ? null : resolvePath(input);
  if (!path) return fetch(input, init);

  let res: Response;
  try {
    res = await fetch(input, init);
  } catch (err) {
    pushToast('error', 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้');
    throw err;
  }

  if (res.ok) {
    const message = options?.successMessage ?? successMessageFor(method, path);
    if (message) pushToast('success', message);
  } else {
    let message = 'ทำรายการไม่สำเร็จ';
    try {
      const json = (await res.clone().json()) as { error?: { message?: string } };
      if (json.error?.message) message = json.error.message;
    } catch {
      // ไม่ใช่ JSON: ใช้ข้อความมาตรฐาน
    }
    pushToast('error', message);
  }
  return res;
}
