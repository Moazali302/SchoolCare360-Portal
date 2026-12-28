import { SuperAdminRevenueTrendPoint } from '@app/core/models/super-admin-revenue.model';
import {
  formatCompactRupees,
  formatMonth,
} from '@app/features/admin/admin-dashboard/dashboard-charts.util';

export interface RevenueBar {
  period: string;
  label: string;
  title: string;
  /** False for months before revenue tracking started. */
  isTracked: boolean;
  /** Tracking started during this month. */
  isPartial: boolean;
  collected: number;
  expected: number;
  rate: number | null;
  assignments: number;
  /** Heights in percent of the plot. */
  collectedPct: number;
  expectedPct: number;
}

export interface RevenueChart {
  bars: RevenueBar[];
  ticks: { label: string; position: number }[];
}

const TICK_COUNT = 3;

export function buildRevenueChart(trend: readonly SuperAdminRevenueTrendPoint[]): RevenueChart {
  const max = Math.max(
    0,
    ...trend.flatMap(({ collected, expected }) => [collected ?? 0, expected ?? 0]),
  );
  const toPercent = (amount: number) => (max ? (amount / max) * 100 : 0);
  return {
    bars: trend.map((point) => {
      const collected = point.collected ?? 0;
      const expected = point.expected ?? 0;
      return {
        period: point.period,
        label: point.label,
        title: formatMonth(point.period, { month: 'long', year: 'numeric' }),
        isTracked: point.available,
        isPartial: point.partial,
        collected,
        expected,
        rate: point.collectionRate,
        assignments: point.assignmentCount ?? 0,
        collectedPct: toPercent(collected),
        expectedPct: toPercent(expected),
      };
    }),
    ticks: Array.from({ length: max ? TICK_COUNT + 1 : 1 }, (_, index) => ({
      label: formatCompactRupees((max * index) / TICK_COUNT),
      position: (index / TICK_COUNT) * 100,
    })),
  };
}
