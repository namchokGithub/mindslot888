import { useEffect, useRef, useState } from 'react';
import * as echarts from 'echarts/core';
import { BarChart, LineChart } from 'echarts/charts';
import {
  GridComponent,
  LegendComponent,
  MarkLineComponent,
  TitleComponent,
  TooltipComponent,
} from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import type { EChartsCoreOption } from 'echarts/core';
import { useSettingsStore } from '@/stores/settings';
import { useReducedMotion } from '@/shared/hooks/useReducedMotion';

echarts.use([
  LineChart,
  BarChart,
  GridComponent,
  TooltipComponent,
  TitleComponent,
  LegendComponent,
  MarkLineComponent,
  CanvasRenderer,
]);

export interface ChartProps {
  title: string;
  summary: string;
  option: EChartsCoreOption;
  height?: number;
  tableHeaders?: string[];
  tableRows?: (string | number)[][];
  className?: string;
}

const MAX_LEGEND_SERIES = 6;
const LEGEND_GRID_TOP = 56;

/**
 * Places the legend above the plot so it never covers the x-axis. Single-series charts are
 * described by their title, and larger sets would not fit, so both have no legend.
 */
function withLegendLayout(option: EChartsCoreOption, textColor: string): EChartsCoreOption {
  const seriesCount = Array.isArray(option.series) ? option.series.length : 1;
  if (seriesCount < 2 || seriesCount > MAX_LEGEND_SERIES) {
    return { ...option, legend: { show: false } };
  }
  const grid = (option.grid ?? {}) as { top?: number };
  return {
    ...option,
    legend: {
      ...(option.legend as object | undefined),
      type: 'scroll',
      top: 0,
      textStyle: { color: textColor },
    },
    grid: { ...grid, top: Math.max(grid.top ?? 0, LEGEND_GRID_TOP) },
  };
}

export function Chart({
  title,
  summary,
  option,
  height = 280,
  tableHeaders,
  tableRows,
  className,
}: ChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const instanceRef = useRef<echarts.ECharts | null>(null);
  const theme = useSettingsStore((s) => s.theme);
  const language = useSettingsStore((s) => s.language);
  const reducedMotion = useReducedMotion();
  const [showTable, setShowTable] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || showTable) {
      return;
    }

    // Guard against headless/jsdom environments where Canvas 2D context is unavailable
    const probe = document.createElement('canvas');
    let hasCanvas2d: boolean;
    try {
      hasCanvas2d = Boolean(probe.getContext?.('2d'));
    } catch {
      hasCanvas2d = false;
    }
    if (!hasCanvas2d) {
      return;
    }

    const chart = echarts.init(el, undefined, { renderer: 'canvas' });
    instanceRef.current = chart;

    const textColor = theme === 'dark' ? '#FFF4DC' : '#0C0A08';
    const mutedColor = theme === 'dark' ? '#C9B896' : '#6B5636';
    const borderColor = theme === 'dark' ? '#49351C' : '#D4AF37';
    const bgColor = 'transparent';

    chart.setOption(
      {
        backgroundColor: bgColor,
        animation: !reducedMotion,
        animationDuration: reducedMotion ? 0 : 200,
        textStyle: {
          color: textColor,
          fontFamily: 'Sarabun, system-ui, sans-serif',
        },
        tooltip: {
          backgroundColor: theme === 'dark' ? '#1A1510' : '#FFFBF2',
          borderColor,
          textStyle: { color: textColor },
        },
        ...withLegendLayout(option, mutedColor),
      },
      true,
    );

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            chart.resize();
          })
        : null;
    observer?.observe(el);

    return () => {
      observer?.disconnect();
      chart.dispose();
      instanceRef.current = null;
    };
  }, [option, theme, reducedMotion, showTable]);

  const hasTable = Boolean(tableHeaders && tableRows && tableRows.length > 0);

  return (
    <figure
      className={`rounded-xl border border-ms-border bg-ms-surface p-4 ${className ?? ''}`}
    >
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <figcaption className="font-heading text-base font-semibold text-ms-gold">
            {title}
          </figcaption>
          <p className="mt-0.5 text-xs text-ms-muted">{summary}</p>
        </div>
        {hasTable && (
          <button
            type="button"
            onClick={() => setShowTable((prev) => !prev)}
            className="min-h-[36px] rounded-lg border border-ms-border-control bg-ms-bg px-3 text-xs font-medium text-ms-text"
          >
            {showTable
              ? language === 'th'
                ? 'ดูกราฟ'
                : 'View chart'
              : language === 'th'
                ? 'ดูตารางข้อมูล'
                : 'View data table'}
          </button>
        )}
      </div>

      {showTable && hasTable ? (
        <div className="max-h-[320px] overflow-auto rounded-lg border border-ms-border">
          <table className="w-full border-collapse text-left text-xs tabular-nums">
            <thead className="sticky top-0 bg-ms-bg text-ms-muted">
              <tr>
                {tableHeaders!.map((header) => (
                  <th key={header} scope="col" className="border-b border-ms-border px-3 py-2">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tableRows!.map((row, rowIdx) => (
                <tr key={rowIdx} className="border-b border-ms-border/50 last:border-b-0">
                  {row.map((cell, cellIdx) => (
                    <td key={cellIdx} className="px-3 py-1.5 text-ms-text">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div
          ref={containerRef}
          role="img"
          aria-label={`${title}. ${summary}`}
          style={{ height: `${height}px` }}
          className="w-full"
        />
      )}
    </figure>
  );
}
