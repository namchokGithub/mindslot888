import { useEffect, useState } from 'react';
import { useSettingsStore } from '@/stores/settings';

export function useReducedMotion(): boolean {
  const pref = useSettingsStore((s) => s.motion);
  const [systemReduced, setSystemReduced] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setSystemReduced(media.matches);
    onChange();
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  if (pref === 'reduced') return true;
  if (pref === 'full') return false;
  return systemReduced;
}
