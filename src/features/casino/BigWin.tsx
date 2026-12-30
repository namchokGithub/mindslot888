import { useEffect, useEffectEvent } from 'react';
import { Dialog } from 'radix-ui';
import type { TrialResult } from '@/engine';
import { getMessages } from '@/app/i18n/messages';
import { useReducedMotion } from '@/shared/hooks/useReducedMotion';
import { formatNumber } from '@/shared/utils/format';
import { useSettingsStore } from '@/stores/settings';
import { CountUp } from './CountUp';

const CLOSE_AFTER_MS = 4000;
const COINS = Array.from({ length: 24 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: ((i * 7) % 12) / 10,
  size: 14 + ((i * 5) % 14),
}));

export function BigWin({ trial, onClose }: { trial: TrialResult; onClose: () => void }) {
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);
  const reducedMotion = useReducedMotion();
  const multiple = trial.payout / trial.wager;
  const close = useEffectEvent(onClose);

  useEffect(() => {
    const timer = window.setTimeout(() => close(), CLOSE_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="dark fixed inset-0 z-40 bg-black/90" />
        <Dialog.Content
          aria-describedby={undefined}
          onClick={onClose}
          className="dark fixed inset-0 z-40 flex cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden p-6 text-center outline-none"
        >
          {!reducedMotion &&
            COINS.map((coin) => (
              <span
                key={coin.left}
                aria-hidden="true"
                className="casino-coin"
                style={{
                  left: `${coin.left}%`,
                  width: coin.size,
                  height: coin.size,
                  animationDelay: `${coin.delay}s`,
                }}
              />
            ))}
          <Dialog.Title className="casino-pop font-heading text-5xl font-bold text-ms-gold-highlight sm:text-7xl">
            {msg(multiple >= 50 ? 'casino:megaWin' : 'casino:bigWin')}
          </Dialog.Title>
          <p className="font-heading text-4xl font-semibold tabular-nums text-ms-text sm:text-6xl">
            +<CountUp amount={trial.payout} />
          </p>
          <p className="text-lg font-semibold tabular-nums text-ms-gold">
            {formatNumber(multiple, lang)}x
          </p>
          <p className="text-sm text-ms-muted">{msg('casino:virtualCreditsOnly')}</p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
