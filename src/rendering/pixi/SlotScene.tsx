import 'pixi.js/unsafe-eval';
import { useEffect, useRef } from 'react';
import { Application, Assets, Container, Graphics, Sprite, Text, type Texture } from 'pixi.js';
import gsap from 'gsap';
import type { SlotSymbol } from '@/engine';
import {
  PLACEHOLDER_REGISTRY,
  artworkUrl,
  type PlaceholderAssetId,
} from '@/shared/constants/placeholders';

export interface SlotSceneProps {
  reels: [SlotSymbol, SlotSymbol, SlotSymbol];
  spinKey: number;
  skipAnimation: boolean;
  reducedMotion: boolean;
  /** Makes the last reel stop later. It changes the timing only, never the result. */
  slowLastReel?: boolean;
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

const SCENE_WIDTH = 320;
const SCENE_HEIGHT = 132;
const TILE_WIDTH = 88;
const TILE_HEIGHT = 96;
const SYMBOL_SIZE = 76;
const REEL_GAP = 14;
const TILE_STEP = TILE_HEIGHT + 12;

// Decorative symbols that scroll past. They never affect the result.
const FILLER_SYMBOLS = Object.keys(SYMBOL_ASSET_MAP) as SlotSymbol[];
const FILLER_COUNTS = [5, 8, 11] as const;
// Seconds until each reel stops, from left to right
const STOP_SECONDS = [0.5, 0.85, 1.2] as const;
const SLOW_LAST_REEL_SECONDS = 2.6;

interface Reel {
  strip: Container;
  symbol: SlotSymbol;
}

/** Loads the symbol pictures. A symbol without a picture shows its name. */
async function loadSymbolPictures(): Promise<void> {
  const urls = Object.values(SYMBOL_ASSET_MAP).flatMap((assetId) => artworkUrl(assetId) ?? []);
  await Promise.allSettled(urls.map((url) => Assets.load<Texture>(url)));
}

function createSymbolTile(symbol: SlotSymbol, width: number, height: number): Container {
  const container = new Container();
  const entry = PLACEHOLDER_REGISTRY[SYMBOL_ASSET_MAP[symbol]];
  const bg = new Graphics();
  bg.roundRect(0, 0, width, height, 10);
  bg.fill(entry.color);
  bg.stroke({ width: 2, color: '#D4AF37' });
  container.addChild(bg);

  const url = artworkUrl(entry.assetId);
  if (url && Assets.cache.has(url)) {
    const picture = new Sprite(Assets.get<Texture>(url));
    picture.anchor.set(0.5);
    picture.setSize(SYMBOL_SIZE);
    picture.x = width / 2;
    picture.y = height / 2;
    container.addChild(picture);
    return container;
  }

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
  return container;
}

/** Replaces the strip. The first symbol is in view and each later one sits a step above it. */
function fillStrip(reel: Reel, symbols: SlotSymbol[]) {
  for (const child of reel.strip.removeChildren()) {
    child.destroy({ children: true });
  }
  symbols.forEach((symbol, index) => {
    const tile = createSymbolTile(symbol, TILE_WIDTH, TILE_HEIGHT);
    tile.y = -index * TILE_STEP;
    reel.strip.addChild(tile);
  });
  reel.strip.y = 0;
}

export function SlotScene({
  reels,
  spinKey,
  skipAnimation,
  reducedMotion,
  slowLastReel = false,
  onAnimationEnd,
}: SlotSceneProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const appRef = useRef<Application | null>(null);
  const reelsRef = useRef<Reel[]>([]);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const symbolsRef = useRef(reels);
  const lastSpinKeyRef = useRef(spinKey);
  useEffect(() => {
    symbolsRef.current = reels;
  }, [reels]);
  const onEndRef = useRef(onAnimationEnd);
  useEffect(() => {
    onEndRef.current = onAnimationEnd;
  }, [onAnimationEnd]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;

    const app = new Application();

    void app
      .init({
        width: SCENE_WIDTH,
        height: SCENE_HEIGHT,
        // The host element supplies the themed background
        backgroundAlpha: 0,
        // The page shows the scene at up to twice its logical size
        resolution: Math.min(window.devicePixelRatio || 1, 2) * 2,
        antialias: true,
        autoStart: false,
      })
      .then(loadSymbolPictures)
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

        const startX = (SCENE_WIDTH - (TILE_WIDTH * 3 + REEL_GAP * 2)) / 2;
        const y = (SCENE_HEIGHT - TILE_HEIGHT) / 2;

        reelsRef.current = symbolsRef.current.map((symbol, i) => {
          const frame = new Container();
          frame.x = startX + i * (TILE_WIDTH + REEL_GAP);
          frame.y = y;
          // One extra pixel on each side keeps the tile border inside the mask
          const mask = new Graphics().rect(-1, -1, TILE_WIDTH + 2, TILE_HEIGHT + 2).fill('#FFFFFF');
          const strip = new Container();
          frame.addChild(mask, strip);
          frame.mask = mask;
          app.stage.addChild(frame);

          const reel: Reel = { strip, symbol };
          fillStrip(reel, [symbol]);
          return reel;
        });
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
      reelsRef.current = [];
    };
  }, []);

  useEffect(() => {
    const app = appRef.current;
    const sceneReels = reelsRef.current;
    const isNewSpin = spinKey !== lastSpinKeyRef.current;
    lastSpinKeyRef.current = spinKey;
    if (!app || sceneReels.length !== 3) {
      if (spinKey > 0) {
        onEndRef.current?.();
      }
      return;
    }

    timelineRef.current?.kill();

    if (spinKey === 0 || !isNewSpin || skipAnimation || reducedMotion) {
      sceneReels.forEach((reel, i) => {
        reel.symbol = reels[i]!;
        fillStrip(reel, [reel.symbol]);
      });
      app.render();
      if (spinKey > 0) {
        onEndRef.current?.();
      }
      return;
    }

    const tl = gsap.timeline({
      onUpdate: () => app.render(),
      onComplete: () => {
        app.ticker.stop();
        app.render();
        onEndRef.current?.();
      },
    });

    sceneReels.forEach((reel, i) => {
      const fillers = Array.from(
        { length: FILLER_COUNTS[i]! },
        (_, n) => FILLER_SYMBOLS[(n * 3 + i * 2) % FILLER_SYMBOLS.length]!,
      );
      const symbols = [reel.symbol, ...fillers, reels[i]!];
      fillStrip(reel, symbols);
      reel.symbol = reels[i]!;
      tl.to(
        reel.strip,
        {
          y: (symbols.length - 1) * TILE_STEP,
          duration: i === 2 && slowLastReel ? SLOW_LAST_REEL_SECONDS : STOP_SECONDS[i]!,
          ease: 'power2.out',
        },
        0,
      );
    });

    timelineRef.current = tl;
  }, [reels, spinKey, skipAnimation, reducedMotion, slowLastReel]);

  return (
    <div
      aria-hidden="true"
      className="mx-auto w-full max-w-[640px] overflow-hidden rounded-xl border border-ms-border bg-ms-surface p-2"
    >
      <div ref={hostRef} className="aspect-[320/132] w-full" />
    </div>
  );
}
