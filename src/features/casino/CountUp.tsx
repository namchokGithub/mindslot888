import { useEffect, useState } from 'react';
import type { MinorUnits } from '@/engine';
import { useReducedMotion } from '@/shared/hooks/useReducedMotion';
import { formatCredits } from '@/shared/utils/format';
import { useSettingsStore } from '@/stores/settings';

/** Counts from zero to the amount. Give it a new `key` for each amount. */
export function CountUp({ amount, seconds = 1.5 }: { amount: MinorUnits; seconds?: number }) {
  const lang = useSettingsStore((s) => s.language);
  const reducedMotion = useReducedMotion();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (reducedMotion) return;
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const next = Math.min(1, Math.max(0, (now - start) / (seconds * 1000)));
      setProgress(next);
      if (next < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [reducedMotion, seconds]);

  const shown =
    reducedMotion || progress === 1 ? amount : Math.floor((amount * progress) / 100) * 100;
  return <>{formatCredits(shown, lang, { showUnit: false })}</>;
}
