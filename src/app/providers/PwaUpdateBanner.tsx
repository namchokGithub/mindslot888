import { useEffect, useRef, useState } from 'react';
import { useSettingsStore } from '@/stores/settings';
import { useSimulationStore } from '@/stores/simulation';

export function PwaUpdateBanner() {
  const lang = useSettingsStore((s) => s.language);
  const runStatus = useSimulationStore((s) => s.run.status);
  const [needRefresh, setNeedRefresh] = useState(false);
  const updateSwRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);

  useEffect(() => {
    if (import.meta.env.MODE === 'test') {
      return;
    }
    let cancelled = false;
    void import('virtual:pwa-register')
      .then(({ registerSW }) => {
        if (cancelled) return;
        const updateSW = registerSW({
          immediate: false,
          onNeedRefresh() {
            setNeedRefresh(true);
          },
        });
        updateSwRef.current = updateSW;
      })
      .catch(() => {
        // Ignore SW registration failure in unsupported environments
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (!needRefresh) {
    return null;
  }

  const isBusy = runStatus === 'running' || runStatus === 'paused';

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-wrap items-center justify-between gap-2 border-b border-ms-border bg-ms-surface px-4 py-2 text-xs text-ms-text"
    >
      <span>
        {lang === 'th' ? 'มีเวอร์ชันใหม่ของแอปพร้อมใช้งาน' : 'An update is available.'}
      </span>
      <button
        type="button"
        disabled={isBusy}
        onClick={() => {
          if (!isBusy) {
            void updateSwRef.current?.(true);
          }
        }}
        className="btn-primary-gold min-h-[36px] rounded-lg px-3 text-xs font-semibold disabled:opacity-50"
      >
        {isBusy
          ? lang === 'th'
            ? 'รอการจำลองเสร็จสิ้น'
            : 'Wait for run to finish'
          : lang === 'th'
            ? 'อัปเดตตอนนี้'
            : 'Update now'}
      </button>
    </div>
  );
}
