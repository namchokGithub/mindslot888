import 'pixi.js/unsafe-eval';
import { useEffect, useRef } from 'react';
import { Application, Container, Graphics, Text } from 'pixi.js';
import gsap from 'gsap';
import type { SlotSymbol } from '@/engine';
import { PLACEHOLDER_REGISTRY, type PlaceholderAssetId } from '@/shared/constants/placeholders';

export interface SlotSceneProps {
  reels: [SlotSymbol, SlotSymbol, SlotSymbol];
  spinKey: number;
  skipAnimation: boolean;
  reducedMotion: boolean;
  onAnimationEnd?: () => void;
}

const SYMBOL_ASSET_MAP: Record<SlotSymbol, PlaceholderAssetId> = {
  SEVEN: 'symbol-seven',
  CROWN: 'symbol-crown',
  BELL: 'symbol-bell',
  GEM: 'symbol-gem',
  CLOVER: 'symbol-clover',
  CHERRY: 'symbol-cherry',
  BLANK: 'symbol-blank',
};

function drawSymbolTile(container: Container, symbol: SlotSymbol, width: number, height: number) {
  container.removeChildren();
  const entry = PLACEHOLDER_REGISTRY[SYMBOL_ASSET_MAP[symbol]];
  const bg = new Graphics();
  bg.roundRect(0, 0, width, height, 10);
  bg.fill(entry.color);
  bg.stroke({ width: 2, color: '#D4AF37' });
  container.addChild(bg);

  const label = new Text({
    text: symbol,
    style: {
      fill: entry.labelColor,
      fontFamily: 'Kanit, system-ui, sans-serif',
      fontSize: 16,
      fontWeight: '600',
    },
  });
  label.anchor.set(0.5);
  label.x = width / 2;
  label.y = height / 2;
  container.addChild(label);
}

export function SlotScene({
  reels,
  spinKey,
  skipAnimation,
  reducedMotion,
  onAnimationEnd,
}: SlotSceneProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const appRef = useRef<Application | null>(null);
  const reelContainersRef = useRef<Container[]>([]);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const onEndRef = useRef(onAnimationEnd);
  useEffect(() => {
    onEndRef.current = onAnimationEnd;
  }, [onAnimationEnd]);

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
        backgroundColor: '#1A1510',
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

        const tileW = 88;
        const tileH = 96;
        const gap = 14;
        const startX = (width - (tileW * 3 + gap * 2)) / 2;
        const y = (height - tileH) / 2;

        const containers: Container[] = [];
        for (let i = 0; i < 3; i += 1) {
          const c = new Container();
          c.x = startX + i * (tileW + gap);
          c.y = y;
          drawSymbolTile(c, reels[i]!, tileW, tileH);
          app.stage.addChild(c);
          containers.push(c);
        }
        reelContainersRef.current = containers;
        app.render();
      })
      .catch(() => {
        // Fallback when WebGL/Canvas is unavailable in headless environments
      });

    const handleVisibility = () => {
      const activeApp = appRef.current;
      if (!activeApp) return;
      if (document.hidden) {
        activeApp.ticker.stop();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', handleVisibility);
      timelineRef.current?.kill();
      timelineRef.current = null;
      if (appRef.current) {
        appRef.current.destroy(true);
        appRef.current = null;
      }
      reelContainersRef.current = [];
    };
    // Initialize Pixi application once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const app = appRef.current;
    const containers = reelContainersRef.current;
    if (!app || containers.length !== 3) {
      if (spinKey > 0) {
        onEndRef.current?.();
      }
      return;
    }

    timelineRef.current?.kill();
    const tileW = 88;
    const tileH = 96;
    const baseY = 18;

    for (let i = 0; i < 3; i += 1) {
      drawSymbolTile(containers[i]!, reels[i]!, tileW, tileH);
      containers[i]!.y = baseY;
    }

    if (spinKey === 0 || skipAnimation || reducedMotion) {
      app.render();
      if (spinKey > 0) {
        onEndRef.current?.();
      }
      return;
    }

    // Scroll and stop left-to-right within 1.2s total, identical for wins and losses
    const tl = gsap.timeline({
      onUpdate: () => app.render(),
      onComplete: () => {
        app.ticker.stop();
        app.render();
        onEndRef.current?.();
      },
    });

    containers.forEach((c, idx) => {
      c.y = baseY - 26;
      c.alpha = 0.4;
      tl.to(
        c,
        {
          y: baseY,
          alpha: 1,
          duration: 0.36,
          ease: 'power2.out',
        },
        idx * 0.35,
      );
    });

    timelineRef.current = tl;
  }, [reels, spinKey, skipAnimation, reducedMotion]);

  return (
    <div
      aria-hidden="true"
      className="mx-auto w-full max-w-[340px] overflow-hidden rounded-xl border border-ms-border bg-ms-surface p-2"
    >
      <div ref={hostRef} className="min-h-[132px] w-full" />
    </div>
  );
}
