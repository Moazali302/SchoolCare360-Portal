import { DashboardFeeMonth, DashboardMonthCount } from '@app/core/models/admin-dashboard.model';

export type ChartPeriod = 'Monthly' | 'Quarterly' | 'Yearly';

export interface FeeBar {
  label: string;
  title: string;
  /** Last month of the bar; the fees page opens on it. */
  month: string;
  collected: number;
  pending: number;
  overdue: number;
  /** Collected out of everything due; null without fees. */
  rate: number | null;
  collectedPct: number;
  pendingPct: number;
}

export interface FeeChart {
  bars: FeeBar[];
  ticks: { label: string; position: number }[];
}

export interface SparkPoint {
  x: number;
  y: number;
  label: string;
}

export interface Sparkline {
  line: string;
  points: SparkPoint[];
}

export interface DonutSegment {
  tone: 'paid' | 'pending' | 'overdue';
  label: string;
  amount: number;
  percent: number;
  dashArray: string;
  dashOffset: number;
}

export const SPARK_WIDTH = 80;
export const SPARK_HEIGHT = 28;
export const DONUT_RADIUS = 48;

const SPARK_PADDING = 3;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;
const DONUT_GAP = 2;
const TICK_COUNT = 4;
const VISIBLE_BARS: Record<ChartPeriod, number> = { Monthly: 6, Quarterly: 4, Yearly: 3 };

const compactNumber = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumFractionDigits: 2,
});
const fullNumber = new Intl.NumberFormat('en', { maximumFractionDigits: 0 });

export const formatRupees = (amount: number): string => `Rs ${fullNumber.format(amount)}`;
export const formatCompactRupees = (amount: number): string =>
  `Rs ${compactNumber.format(amount)}`;

/** "2026-12" → "Dec", "December" or "Dec 2026" */
export function formatMonth(month: string, options: Intl.DateTimeFormatOptions): string {
  const [year, monthNo] = month.split('-').map(Number);
  return new Intl.DateTimeFormat('en-GB', options).format(new Date(year, monthNo - 1, 1));
}

export function buildFeeChart(months: DashboardFeeMonth[], period: ChartPeriod): FeeChart {
  const groups = new Map<string, DashboardFeeMonth[]>();
  for (const month of months) {
    const key = groupKey(month.month, period);
    groups.set(key, [...(groups.get(key) ?? []), month]);
  }
  const totals = [...groups].slice(-VISIBLE_BARS[period]).map(([key, group]) => ({
    ...groupLabels(key, period),
    month: group[group.length - 1].month,
    ...totalFees(group),
  }));

  const step = niceStep(
    Math.max(...totals.flatMap(({ collected, pending }) => [collected, pending]), 0) / TICK_COUNT,
  );
  const max = step * TICK_COUNT;
  return {
    bars: totals.map((bar) => ({
      ...bar,
      collectedPct: (bar.collected / max) * 100,
      pendingPct: (bar.pending / max) * 100,
    })),
    ticks: Array.from({ length: TICK_COUNT }, (_, index) => ({
      label: compactNumber.format(step * (index + 1)),
      position: ((index + 1) / TICK_COUNT) * 100,
    })),
  };
}

/** `unit` names the counted thing, e.g. "students". */
export function buildSparkline(trend: DashboardMonthCount[], unit: string): Sparkline {
  const counts = trend.map(({ count }) => count);
  const min = Math.min(...counts);
  const range = Math.max(...counts) - min;
  const height = SPARK_HEIGHT - 2 * SPARK_PADDING;
  const points = trend.map(({ month, count }, index) => ({
    x: (index * SPARK_WIDTH) / Math.max(trend.length - 1, 1),
    // Equal counts give a flat line in the middle.
    y: SPARK_HEIGHT - SPARK_PADDING - (range ? (count - min) / range : 0.5) * height,
    label: `${formatMonth(month, { month: 'short', year: 'numeric' })}: ${fullNumber.format(count)} ${unit}`,
  }));
  return { points, line: points.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ') };
}

/** Pending leaves out the overdue part, so the three segments add up to all fees. */
export function buildDonut({
  collected,
  pending,
  overdue,
}: Omit<DashboardFeeMonth, 'month'>): DonutSegment[] {
  const total = collected + pending;
  let offset = 0;
  return [
    { tone: 'paid' as const, label: 'Paid', amount: collected },
    { tone: 'pending' as const, label: 'Pending', amount: pending - overdue },
    { tone: 'overdue' as const, label: 'Overdue', amount: overdue },
  ].map((item) => {
    const share = total ? item.amount / total : 0;
    const length = share * DONUT_CIRCUMFERENCE;
    const segment = {
      ...item,
      percent: Math.round(share * 100),
      dashArray: `${Math.max(length - DONUT_GAP, 0)} ${DONUT_CIRCUMFERENCE}`,
      dashOffset: -offset,
    };
    offset += length;
    return segment;
  });
}

function totalFees(months: DashboardFeeMonth[]) {
  const sum = (key: 'collected' | 'pending' | 'overdue') =>
    months.reduce((total, month) => total + month[key], 0);
  const collected = sum('collected');
  const pending = sum('pending');
  const due = collected + pending;
  return {
    collected,
    pending,
    overdue: sum('overdue'),
    rate: due ? Math.round((collected / due) * 100) : null,
  };
}

function groupKey(month: string, period: ChartPeriod): string {
  if (period === 'Monthly') return month;
  const [year, monthNo] = month.split('-');
  return period === 'Yearly' ? year : `Q${Math.ceil(Number(monthNo) / 3)} ${year}`;
}

function groupLabels(key: string, period: ChartPeriod): { label: string; title: string } {
  if (period !== 'Monthly') return { label: key, title: key };
  return {
    label: formatMonth(key, { month: 'short' }),
    title: formatMonth(key, { month: 'long', year: 'numeric' }),
  };
}

/** Rounds up to 1, 2, 2.5 or 5 times a power of ten, for readable axis labels. */
export function niceStep(value: number): number {
  if (value <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(value));
  return ([1, 2, 2.5, 5].find((factor) => factor * power >= value) ?? 10) * power;
}
