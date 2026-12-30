import type { EChartsCoreOption } from 'echarts/core';
import type { AppLanguage } from '@/app/i18n/setup';
import type { ComparisonArmResult, MinorUnits, RunSummary } from '@/engine';
import {
  formatCredits,
  formatNumber,
  formatPercent,
  minorToCredits,
} from '@/shared/utils/format';

export interface ChartPayload {
  option: EChartsCoreOption;
  tableHeaders: string[];
  tableRows: (string | number)[][];
}

interface ChartPalette {
  text: string;
  muted: string;
  border: string;
  tooltipBg: string;
  gridLine: string;
  gold: string;
  info: string;
  gain: string;
  loss: string;
  series: [string, string, string, string];
}

function getPalette(theme: 'dark' | 'light'): ChartPalette {
  if (theme === 'dark') {
    return {
      text: '#FFF4DC',
      muted: '#C9B896',
      border: '#49351C',
      tooltipBg: '#1A1510',
      gridLine: 'rgba(201, 184, 150, 0.16)',
      gold: '#D4AF37',
      info: '#8FB8DE',
      gain: '#7FC8A9',
      loss: '#F08A8A',
      series: ['#D4AF37', '#8FB8DE', '#7FC8A9', '#F08A8A'],
    };
  }
  return {
    text: '#0C0A08',
    muted: '#6B5636',
    border: '#D4AF37',
    tooltipBg: '#FFFBF2',
    gridLine: 'rgba(107, 86, 54, 0.16)',
    gold: '#7A5A12',
    info: '#2A5D8F',
    gain: '#1F6B4A',
    loss: '#A3262F',
    series: ['#7A5A12', '#2A5D8F', '#1F6B4A', '#A3262F'],
  };
}

function baseTooltip(palette: ChartPalette): Record<string, unknown> {
  return {
    trigger: 'axis',
    backgroundColor: palette.tooltipBg,
    borderColor: palette.border,
    textStyle: { color: palette.text },
  };
}

function baseLegend(palette: ChartPalette): Record<string, unknown> {
  return {
    bottom: 0,
    textStyle: { color: palette.muted, fontSize: 12 },
  };
}

function downsample<T>(items: readonly T[], maxPoints: number): T[] {
  if (items.length <= maxPoints) {
    return [...items];
  }
  const result: T[] = [];
  const step = (items.length - 1) / (maxPoints - 1);
  for (let i = 0; i < maxPoints; i++) {
    const idx = Math.round(i * step);
    result.push(items[idx]!);
  }
  return result;
}

export function buildRtpConvergenceChart(
  summary: RunSummary,
  theoreticalRtp: number,
  lang: AppLanguage,
  theme: 'dark' | 'light',
): ChartPayload {
  const palette = getPalette(theme);
  const points = downsample(
    summary.rtpTimeline.filter((p) => p.trial > 0),
    501,
  );
  const data = points.map((p) => [p.trial, Number((p.observedRtp * 100).toFixed(4))]);
  const theoryPct = Number((theoreticalRtp * 100).toFixed(4));

  const xName = lang === 'th' ? 'จำนวนรอบ (สเกลลอการิทึม)' : 'Trials (log scale)';
  const yName = lang === 'th' ? 'RTP ที่เกิดขึ้นจริง (%)' : 'Observed RTP (%)';
  const seriesName = lang === 'th' ? 'RTP ที่เกิดขึ้นจริง' : 'Observed RTP';
  const theoryLabel =
    lang === 'th'
      ? `RTP ตามทฤษฎี (${formatPercent(theoreticalRtp, lang, 2)})`
      : `Theoretical RTP (${formatPercent(theoreticalRtp, lang, 2)})`;

  const option: EChartsCoreOption = {
    tooltip: {
      ...baseTooltip(palette),
      valueFormatter: (value: unknown) =>
        typeof value === 'number' ? `${formatNumber(value, lang, 2, 2)}%` : String(value ?? ''),
    },
    legend: baseLegend(palette),
    grid: { left: 56, right: 24, top: 28, bottom: 58 },
    xAxis: {
      type: 'log',
      min: 1,
      name: xName,
      nameLocation: 'middle',
      nameGap: 28,
      nameTextStyle: { color: palette.muted, fontSize: 11 },
      axisLabel: {
        color: palette.muted,
        formatter: (v: number) => formatNumber(v, lang, 0),
      },
      axisLine: { lineStyle: { color: palette.border } },
      splitLine: { lineStyle: { color: palette.gridLine } },
    },
    yAxis: {
      type: 'value',
      name: yName,
      nameTextStyle: { color: palette.muted, fontSize: 11 },
      axisLabel: {
        color: palette.muted,
        formatter: (v: number) => `${formatNumber(v, lang, 0)}%`,
      },
      splitLine: { lineStyle: { color: palette.gridLine } },
    },
    series: [
      {
        name: seriesName,
        type: 'line',
        showSymbol: false,
        smooth: false,
        data,
        lineStyle: { color: palette.info, width: 2 },
        itemStyle: { color: palette.info },
        markLine: {
          silent: true,
          symbol: 'none',
          lineStyle: { color: palette.gold, type: 'dashed', width: 2 },
          label: {
            color: palette.gold,
            formatter: theoryLabel,
            position: 'insideEndTop',
          },
          data: [{ yAxis: theoryPct }],
        },
      },
    ],
  };

  const tableSample = downsample(points, 25);
  const tableHeaders =
    lang === 'th'
      ? ['รอบที่', 'RTP ที่เกิดขึ้นจริง (%)', 'RTP ตามทฤษฎี (%)', 'ส่วนต่าง (%)']
      : ['Trial', 'Observed RTP (%)', 'Theoretical RTP (%)', 'Difference (%)'];
  const tableRows = tableSample.map((p) => {
    const diff = (p.observedRtp - theoreticalRtp) * 100;
    const sign = diff > 0 ? '+' : '';
    return [
      formatNumber(p.trial, lang, 0),
      formatPercent(p.observedRtp, lang, 2),
      formatPercent(theoreticalRtp, lang, 2),
      `${sign}${formatNumber(diff, lang, 2, 2)}%`,
    ];
  });

  return { option, tableHeaders, tableRows };
}

export function buildCumulativeNetChart(
  summary: RunSummary,
  initialBalance: MinorUnits,
  wager: MinorUnits,
  houseEdge: number,
  lang: AppLanguage,
  theme: 'dark' | 'light',
): ChartPayload {
  const palette = getPalette(theme);
  const points = downsample(summary.timeline, 501);
  const wagerCredits = minorToCredits(wager);

  const actualData = points.map((p) => [
    p.trial,
    Number(minorToCredits(p.balance - initialBalance).toFixed(2)),
  ]);
  const expectedData = points.map((p) => [
    p.trial,
    Number((-p.trial * wagerCredits * houseEdge).toFixed(2)),
  ]);

  const xName = lang === 'th' ? 'จำนวนรอบ' : 'Trials';
  const yName = lang === 'th' ? 'ผลสุทธิสะสม (เครดิตจำลอง)' : 'Cumulative net (credits)';
  const actualLabel = lang === 'th' ? 'ผลสุทธิจริง' : 'Actual net';
  const expectedLabel = lang === 'th' ? 'ผลสุทธิคาดหมายตามทฤษฎี' : 'Expected net';

  const option: EChartsCoreOption = {
    tooltip: {
      ...baseTooltip(palette),
      valueFormatter: (value: unknown) =>
        typeof value === 'number'
          ? `${value > 0 ? '+' : ''}${formatNumber(value, lang, 2)} ${
              lang === 'th' ? 'เครดิตจำลอง' : 'credits'
            }`
          : String(value ?? ''),
    },
    legend: baseLegend(palette),
    grid: { left: 68, right: 20, top: 28, bottom: 58 },
    xAxis: {
      type: 'value',
      name: xName,
      nameLocation: 'middle',
      nameGap: 28,
      nameTextStyle: { color: palette.muted, fontSize: 11 },
      axisLabel: {
        color: palette.muted,
        formatter: (v: number) => formatNumber(v, lang, 0),
      },
      axisLine: { lineStyle: { color: palette.border } },
      splitLine: { lineStyle: { color: palette.gridLine } },
    },
    yAxis: {
      type: 'value',
      name: yName,
      nameTextStyle: { color: palette.muted, fontSize: 11 },
      axisLabel: {
        color: palette.muted,
        formatter: (v: number) => formatNumber(v, lang, 0),
      },
      splitLine: { lineStyle: { color: palette.gridLine } },
    },
    series: [
      {
        name: actualLabel,
        type: 'line',
        showSymbol: false,
        data: actualData,
        lineStyle: { color: palette.loss, width: 2 },
        itemStyle: { color: palette.loss },
      },
      {
        name: expectedLabel,
        type: 'line',
        showSymbol: false,
        data: expectedData,
        lineStyle: { color: palette.gold, width: 2, type: 'dashed' },
        itemStyle: { color: palette.gold },
      },
    ],
  };

  const tableSample = downsample(points, 25);
  const tableHeaders =
    lang === 'th'
      ? ['รอบที่', 'ผลสุทธิจริง (เครดิตจำลอง)', 'ผลสุทธิคาดหมาย (เครดิตจำลอง)']
      : ['Trial', 'Actual net (credits)', 'Expected net (credits)'];
  const tableRows = tableSample.map((p) => {
    const actualMinor = p.balance - initialBalance;
    const expectedMinor = Math.round(-p.trial * wager * houseEdge);
    return [
      formatNumber(p.trial, lang, 0),
      formatCredits(actualMinor, lang, { signed: true, showUnit: false }),
      formatCredits(expectedMinor, lang, { signed: true, showUnit: false }),
    ];
  });

  return { option, tableHeaders, tableRows };
}

export function buildOutcomeDistributionChart(
  summary: RunSummary,
  lang: AppLanguage,
  theme: 'dark' | 'light',
): ChartPayload {
  const palette = getPalette(theme);
  const categories =
    lang === 'th'
      ? ['กำไรสุทธิ', 'เท่าทุน', 'ได้คืนบางส่วน (ขาดทุน)', 'เสียเต็ม']
      : ['Net win', 'Break even', 'Partial return (loss)', 'Total loss'];

  const counts = [
    summary.netWinTrials,
    summary.breakEvenTrials,
    summary.partialReturnTrials,
    summary.totalLossTrials,
  ];
  const barColors = [palette.gain, palette.info, palette.gold, palette.loss];

  const option: EChartsCoreOption = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      backgroundColor: palette.tooltipBg,
      borderColor: palette.border,
      textStyle: { color: palette.text },
      valueFormatter: (value: unknown) =>
        typeof value === 'number'
          ? `${formatNumber(value, lang, 0)} ${lang === 'th' ? 'รอบ' : 'trials'}`
          : String(value ?? ''),
    },
    grid: { left: 68, right: 20, top: 28, bottom: 48 },
    xAxis: {
      type: 'category',
      name: lang === 'th' ? 'ประเภทผลลัพธ์ต่อรอบ' : 'Trial outcome category',
      nameLocation: 'middle',
      nameGap: 30,
      nameTextStyle: { color: palette.muted, fontSize: 11 },
      data: categories,
      axisLabel: { color: palette.muted, interval: 0, fontSize: 11 },
      axisLine: { lineStyle: { color: palette.border } },
    },
    yAxis: {
      type: 'value',
      name: lang === 'th' ? 'จำนวนรอบ (รอบ)' : 'Count (trials)',
      nameTextStyle: { color: palette.muted, fontSize: 11 },
      axisLabel: {
        color: palette.muted,
        formatter: (v: number) => formatNumber(v, lang, 0),
      },
      splitLine: { lineStyle: { color: palette.gridLine } },
    },
    series: [
      {
        name: lang === 'th' ? 'จำนวนรอบ' : 'Trials',
        type: 'bar',
        barMaxWidth: 56,
        data: counts.map((value, idx) => ({
          value,
          itemStyle: { color: barColors[idx], borderRadius: [6, 6, 0, 0] },
        })),
      },
    ],
  };

  const total = Math.max(1, summary.trials);
  const tableHeaders =
    lang === 'th'
      ? ['ประเภทผลลัพธ์', 'จำนวนรอบ', 'สัดส่วน (%)']
      : ['Outcome category', 'Trials', 'Share (%)'];
  const tableRows = categories.map((cat, idx) => [
    cat,
    formatNumber(counts[idx]!, lang, 0),
    formatPercent(counts[idx]! / total, lang, 2),
  ]);

  return { option, tableHeaders, tableRows };
}

export function buildComparisonRtpChart(
  results: ComparisonArmResult[],
  lang: AppLanguage,
  theme: 'dark' | 'light',
): ChartPayload {
  const palette = getPalette(theme);
  const xName = lang === 'th' ? 'จำนวนรอบ (สเกลลอการิทึม)' : 'Trials (log scale)';
  const yName = lang === 'th' ? 'RTP ที่เกิดขึ้นจริง (%)' : 'Observed RTP (%)';

  const series = results.map((arm, idx) => {
    const color = palette.series[idx % palette.series.length]!;
    const pts = downsample(
      arm.summary.rtpTimeline.filter((p) => p.trial > 0),
      501,
    );
    return {
      name: arm.label,
      type: 'line',
      showSymbol: false,
      data: pts.map((p) => [p.trial, Number((p.observedRtp * 100).toFixed(4))]),
      lineStyle: { color, width: 2 },
      itemStyle: { color },
    };
  });

  const option: EChartsCoreOption = {
    tooltip: {
      ...baseTooltip(palette),
      valueFormatter: (value: unknown) =>
        typeof value === 'number' ? `${formatNumber(value, lang, 2, 2)}%` : String(value ?? ''),
    },
    legend: baseLegend(palette),
    grid: { left: 56, right: 20, top: 28, bottom: 64 },
    xAxis: {
      type: 'log',
      min: 1,
      name: xName,
      nameLocation: 'middle',
      nameGap: 28,
      nameTextStyle: { color: palette.muted, fontSize: 11 },
      axisLabel: {
        color: palette.muted,
        formatter: (v: number) => formatNumber(v, lang, 0),
      },
      axisLine: { lineStyle: { color: palette.border } },
      splitLine: { lineStyle: { color: palette.gridLine } },
    },
    yAxis: {
      type: 'value',
      name: yName,
      nameTextStyle: { color: palette.muted, fontSize: 11 },
      axisLabel: {
        color: palette.muted,
        formatter: (v: number) => `${formatNumber(v, lang, 0)}%`,
      },
      splitLine: { lineStyle: { color: palette.gridLine } },
    },
    series,
  };

  const tableHeaders =
    lang === 'th'
      ? ['สถานการณ์', 'จำนวนรอบ', 'RTP ที่เกิดขึ้นจริง (%)']
      : ['Scenario', 'Trials', 'Observed RTP (%)'];
  const tableRows = results.map((arm) => [
    arm.label,
    formatNumber(arm.summary.trials, lang, 0),
    arm.summary.observedRtp === null ? '—' : formatPercent(arm.summary.observedRtp, lang, 2),
  ]);

  return { option, tableHeaders, tableRows };
}

export function buildComparisonNetChart(
  results: ComparisonArmResult[],
  lang: AppLanguage,
  theme: 'dark' | 'light',
): ChartPayload {
  const palette = getPalette(theme);
  const xName = lang === 'th' ? 'จำนวนรอบ' : 'Trials';
  const yName = lang === 'th' ? 'ผลสุทธิสะสม (เครดิตจำลอง)' : 'Cumulative net (credits)';

  const series = results.map((arm, idx) => {
    const color = palette.series[idx % palette.series.length]!;
    const pts = downsample(arm.summary.timeline, 501);
    const initial = arm.config.initialBalance;
    return {
      name: arm.label,
      type: 'line',
      showSymbol: false,
      data: pts.map((p) => [p.trial, Number(minorToCredits(p.balance - initial).toFixed(2))]),
      lineStyle: { color, width: 2 },
      itemStyle: { color },
    };
  });

  const option: EChartsCoreOption = {
    tooltip: {
      ...baseTooltip(palette),
      valueFormatter: (value: unknown) =>
        typeof value === 'number'
          ? `${value > 0 ? '+' : ''}${formatNumber(value, lang, 2)} ${
              lang === 'th' ? 'เครดิตจำลอง' : 'credits'
            }`
          : String(value ?? ''),
    },
    legend: baseLegend(palette),
    grid: { left: 68, right: 20, top: 28, bottom: 64 },
    xAxis: {
      type: 'value',
      name: xName,
      nameLocation: 'middle',
      nameGap: 28,
      nameTextStyle: { color: palette.muted, fontSize: 11 },
      axisLabel: {
        color: palette.muted,
        formatter: (v: number) => formatNumber(v, lang, 0),
      },
      axisLine: { lineStyle: { color: palette.border } },
      splitLine: { lineStyle: { color: palette.gridLine } },
    },
    yAxis: {
      type: 'value',
      name: yName,
      nameTextStyle: { color: palette.muted, fontSize: 11 },
      axisLabel: {
        color: palette.muted,
        formatter: (v: number) => formatNumber(v, lang, 0),
      },
      splitLine: { lineStyle: { color: palette.gridLine } },
    },
    series,
  };

  const tableHeaders =
    lang === 'th'
      ? ['สถานการณ์', 'เครดิตที่ลงรวม', 'เครดิตที่ได้คืนรวม', 'ผลสุทธิ']
      : ['Scenario', 'Total wagered', 'Total paid', 'Net'];
  const tableRows = results.map((arm) => [
    arm.label,
    formatCredits(arm.summary.totalWagered, lang),
    formatCredits(arm.summary.totalPaid, lang),
    formatCredits(arm.summary.net, lang, { signed: true }),
  ]);

  return { option, tableHeaders, tableRows };
}

export function buildBankrollTimelineChart(
  summary: RunSummary,
  initialBalance: MinorUnits,
  lang: AppLanguage,
  theme: 'dark' | 'light',
): ChartPayload {
  const palette = getPalette(theme);
  const points = downsample(summary.timeline, 501);
  const data = points.map((p) => [p.trial, Number(minorToCredits(p.balance).toFixed(2))]);
  const initialCredits = minorToCredits(initialBalance);

  const xName = lang === 'th' ? 'จำนวนรอบ' : 'Trials';
  const yName = lang === 'th' ? 'ยอดเครดิตจำลองคงเหลือ (เครดิต)' : 'Virtual balance (credits)';
  const balanceLabel = lang === 'th' ? 'ยอดเครดิตจำลอง' : 'Virtual balance';
  const startLabel =
    lang === 'th'
      ? `เครดิตเริ่มต้น (${formatCredits(initialBalance, lang, { showUnit: false })})`
      : `Starting balance (${formatCredits(initialBalance, lang, { showUnit: false })})`;

  const option: EChartsCoreOption = {
    tooltip: {
      ...baseTooltip(palette),
      valueFormatter: (value: unknown) =>
        typeof value === 'number'
          ? `${formatNumber(value, lang, 2)} ${lang === 'th' ? 'เครดิตจำลอง' : 'credits'}`
          : String(value ?? ''),
    },
    legend: baseLegend(palette),
    grid: { left: 68, right: 20, top: 28, bottom: 58 },
    xAxis: {
      type: 'value',
      name: xName,
      nameLocation: 'middle',
      nameGap: 28,
      nameTextStyle: { color: palette.muted, fontSize: 11 },
      axisLabel: {
        color: palette.muted,
        formatter: (v: number) => formatNumber(v, lang, 0),
      },
      axisLine: { lineStyle: { color: palette.border } },
      splitLine: { lineStyle: { color: palette.gridLine } },
    },
    yAxis: {
      type: 'value',
      min: 0,
      name: yName,
      nameTextStyle: { color: palette.muted, fontSize: 11 },
      axisLabel: {
        color: palette.muted,
        formatter: (v: number) => formatNumber(v, lang, 0),
      },
      splitLine: { lineStyle: { color: palette.gridLine } },
    },
    series: [
      {
        name: balanceLabel,
        type: 'line',
        showSymbol: false,
        data,
        lineStyle: { color: palette.info, width: 2 },
        itemStyle: { color: palette.info },
        markLine: {
          silent: true,
          symbol: 'none',
          lineStyle: { color: palette.gold, type: 'dashed', width: 1.5 },
          label: {
            color: palette.gold,
            formatter: startLabel,
            position: 'insideEndTop',
          },
          data: [{ yAxis: initialCredits }],
        },
      },
    ],
  };

  const tableSample = downsample(points, 25);
  const tableHeaders =
    lang === 'th'
      ? ['รอบที่', 'ยอดเครดิตจำลองคงเหลือ', 'ผลสุทธิเทียบเริ่มต้น']
      : ['Trial', 'Remaining balance', 'Net vs start'];
  const tableRows = tableSample.map((p) => [
    formatNumber(p.trial, lang, 0),
    formatCredits(p.balance, lang),
    formatCredits(p.balance - initialBalance, lang, { signed: true }),
  ]);

  return { option, tableHeaders, tableRows };
}
