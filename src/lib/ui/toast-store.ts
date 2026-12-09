export type ToastKind = 'success' | 'error';

export interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
}

const MAX_TOASTS = 4;
const SUCCESS_MS = 4000;
const ERROR_MS = 7000;

let toasts: ToastItem[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const timers = new Map<number, ReturnType<typeof setTimeout>>();

function emit() {
  for (const l of listeners) l();
}

export function subscribeToasts(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getToasts(): ToastItem[] {
  return toasts;
}

export function dismissToast(id: number) {
  const timer = timers.get(id);
  if (timer) clearTimeout(timer);
  timers.delete(id);
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

/** แสดงแจ้งเตือนมุมจอ หายเองอัตโนมัติ (ข้อความผิดพลาดค้างนานกว่า) */
export function pushToast(kind: ToastKind, message: string) {
  // ข้อความเดียวกันที่ยังแสดงอยู่ไม่ต้องซ้อนซ้ำ
  const duplicate = toasts.find((t) => t.kind === kind && t.message === message);
  if (duplicate) dismissToast(duplicate.id);

  const id = nextId++;
  toasts = [...toasts, { id, kind, message }].slice(-MAX_TOASTS);
  emit();
  timers.set(
    id,
    setTimeout(() => dismissToast(id), kind === 'error' ? ERROR_MS : SUCCESS_MS)
  );
}
