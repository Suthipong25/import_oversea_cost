'use client';

import { useSyncExternalStore } from 'react';
import { CheckCircle2, AlertTriangle, X } from 'lucide-react';
import { dismissToast, getToasts, subscribeToasts } from '@/lib/ui/toast-store';

const EMPTY: ReturnType<typeof getToasts> = [];

/** แสดงแจ้งเตือนมุมขวาบน (ซ่อนตอนพิมพ์) วางครั้งเดียวใน AppShell */
export function ToastHost() {
  const toasts = useSyncExternalStore(subscribeToasts, getToasts, () => EMPTY);

  return (
    <div
      aria-live="polite"
      className="fixed top-4 right-4 z-[100] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2 print:hidden pointer-events-none"
    >
      {toasts.map((t) => {
        const isError = t.kind === 'error';
        const Icon = isError ? AlertTriangle : CheckCircle2;
        return (
          <div
            key={t.id}
            role={isError ? 'alert' : 'status'}
            className={`toast-enter pointer-events-auto flex items-start gap-2.5 rounded-xl border p-3 text-xs font-medium ${
              isError
                ? 'bg-[var(--status-danger-bg)] border-[var(--status-danger-border)] text-[var(--status-danger-fg)]'
                : 'bg-[var(--status-success-bg)] border-[var(--status-success-border)] text-[var(--status-success-fg)]'
            }`}
            style={{ boxShadow: 'var(--shadow-modal)' }}
          >
            <Icon className="mt-px h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0 flex-1 break-words leading-snug">{t.message}</span>
            <button
              type="button"
              aria-label="ปิดแจ้งเตือน"
              onClick={() => dismissToast(t.id)}
              className="shrink-0 rounded p-0.5 opacity-70 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
