import { describe, expect, it } from 'vitest';
import { successMessageFor } from '@/lib/ui/api-fetch';

describe('successMessageFor', () => {
  it('uses specific Thai messages for known actions', () => {
    expect(successMessageFor('POST', '/api/suppliers')).toBe('เพิ่ม Agent แล้ว');
    expect(successMessageFor('PATCH', '/api/suppliers/abc')).toBe('แก้ไขข้อมูล Agent แล้ว');
    expect(successMessageFor('DELETE', '/api/rates/abc')).toBe('ลบใบราคา Agent แล้ว');
    expect(successMessageFor('POST', '/api/selling-rates/abc/confirm')).toBe('ยืนยันราคาขายแล้ว');
  });

  it('falls back to a generic message by method and ignores reads', () => {
    expect(successMessageFor('POST', '/api/unknown')).toBe('เพิ่มข้อมูลแล้ว');
    expect(successMessageFor('PUT', '/api/unknown/1')).toBe('บันทึกการแก้ไขแล้ว');
    expect(successMessageFor('DELETE', '/api/unknown/1')).toBe('ลบข้อมูลแล้ว');
    expect(successMessageFor('GET', '/api/suppliers')).toBeNull();
  });
});
