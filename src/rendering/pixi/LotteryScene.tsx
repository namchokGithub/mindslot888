import 'pixi.js/unsafe-eval';
import { useEffect, useRef } from 'react';
import { Application, Container, Graphics, Text } from 'pixi.js';
import gsap from 'gsap';
import { PLACEHOLDER_REGISTRY } from '@/shared/constants/placeholders';

export interface LotterySceneProps {
  draw: string;
  spinKey: number;
  skipAnimation: boolean;
  reducedMotion: boolean;
  onAnimationEnd?: () => void;
}

function drawDigitTile(container: Container, digit: string, size: number) {
  container.removeChildren();
  const entry = PLACEHOLDER_REGISTRY['lottery-ball'];
  const bg = new Graphics();
  bg.roundRect(0, 0, size, size, 12);
  bg.fill(entry.color);
  bg.stroke({ width: 2, color: '#D4AF37' });
  container.addChild(bg);

  const label = new Text({
    text: digit,
    style: {
      fill: entry.labelColor,
      fontFamily: 'Kanit, system-ui, sans-serif',
      fontSize: 32,
      fontWeight: '600',
    },
  });
  label.anchor.set(0.5);
  label.x = size / 2;
  label.y = size / 2;
  container.addChild(label);
}

function toDigits(draw: string): string[] {
  return draw.padStart(3, '0').slice(0, 3).split('');
}

export function LotteryScene({
  draw,
  spinKey,
  skipAnimation,
  reducedMotion,
  onAnimationEnd,
}: LotterySceneProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const appRef = useRef<Application | null>(null);
  const digitContainersRef = useRef<Container[]>([]);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const onEndRef = useRef(onAnimationEnd);
  useEffect(() => {
    onEndRef.current = onAnimationEnd;
  }, [onAnimationEnd]);

  const drawRef = useRef(draw);
  const lastSpinKeyRef = useRef(spinKey);
  useEffect(() => {
    drawRef.current = draw;
  }, [draw]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;

    const app = new Application();
    const width = 320;
    const height = 132;

    void app
      .init({
        width,
        height,
        // The host element supplies the themed background
        backgroundAlpha: 0,
        // The page shows the scene at up to twice its logical size
        resolution: Math.min(window.devicePixelRatio || 1, 2) * 2,
        antialias: true,
        autoStart: false,
      })
      .then(() => {
        if (disposed) {
          app.destroy(true);
          return;
        }
        appRef.current = app;
        host.innerHTML = '';
        app.canvas.style.width = '100%';
        app.canvas.style.height = 'auto';
        app.canvas.style.display = 'block';
        host.appendChild(app.canvas);

        const size = 84;
        const gap = 16;
        const startX = (width - (size * 3 + gap * 2)) / 2;
        const y = (height - size) / 2;

        const digits = toDigits(drawRef.current);
        const containers: Container[] = [];
        for (let i = 0; i < 3; i += 1) {
          const c = new Container();
          c.x = startX + i * (size + gap);
          c.y = y;
          drawDigitTile(c, digits[i] ?? '0', size);
          app.stage.addChild(c);
          containers.push(c);
        }
        digitContainersRef.current = containers;
        app.render();
      })
      .catch(() => {
        // Fallback when WebGL/Canvas is unavailable in headless environments
      });

    return () => {
      disposed = true;
      timelineRef.current?.kill();
      timelineRef.current = null;
      if (appRef.current) {
        appRef.current.destroy(true);
        appRef.current = null;
      }
      digitContainersRef.current = [];
    };
  }, []);

  useEffect(() => {
    const app = appRef.current;
    const containers = digitContainersRef.current;
    const isNewSpin = spinKey !== lastSpinKeyRef.current;
    lastSpinKeyRef.current = spinKey;
    if (!app || containers.length !== 3) {
      if (spinKey > 0) {
        onEndRef.current?.();
      }
      return;
    }

    timelineRef.current?.kill();
    const size = 84;
    const digits = toDigits(draw);
    for (let i = 0; i < 3; i += 1) {
      drawDigitTile(containers[i]!, digits[i] ?? '0', size);
      containers[i]!.alpha = 1;
    }

    if (spinKey === 0 || !isNewSpin || skipAnimation || reducedMotion) {
      app.render();
      if (spinKey > 0) {
        onEndRef.current?.();
      }
      return;
    }

    // Appear one digit at a time within 1.2s total, identical for wins and losses
    const tl = gsap.timeline({
      onUpdate: () => app.render(),
      onComplete: () => {
        app.ticker.stop();
        app.render();
        onEndRef.current?.();
      },
    });

    containers.forEach((c, idx) => {
      c.alpha = 0;
      tl.to(
        c,
        {
          alpha: 1,
          duration: 0.35,
          ease: 'power2.out',
        },
        idx * 0.35,
      );
    });

    timelineRef.current = tl;
  }, [draw, spinKey, skipAnimation, reducedMotion]);

  return (
    <div
      aria-hidden="true"
      className="mx-auto w-full max-w-[640px] overflow-hidden rounded-xl border border-ms-border bg-ms-surface p-2"
    >
      <div ref={hostRef} className="aspect-[320/132] w-full" />
    </div>
  );
}
