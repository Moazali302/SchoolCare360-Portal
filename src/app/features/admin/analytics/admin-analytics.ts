import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { A11yModule } from '@angular/cdk/a11y';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, finalize } from 'rxjs';
import { FeeAnalytics, FeeRecord } from '@app/core/models/fee.model';
import { AdminFeesService } from '@app/core/services/admin-fees.service';
import { ToastService } from '@app/core/services/toast.service';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import { downloadCsv } from '@app/shared/utlis/csv-export.util';
import {
  DONUT_RADIUS,
  DonutSegment,
  buildDonut,
  formatCompactRupees,
  formatMonth,
  niceStep,
} from '../admin-dashboard/dashboard-charts.util';
import { FinanceOverviewComponent } from './finance-overview';

const CHART = { width: 480, left: 42, right: 440, top: 28, bottom: 160 };
const TICK_COUNT = 4;
const LOW_COLLECTION_PERCENT = 60;

@Component({
  selector: 'app-admin-analytics',
  standalone: true,
  imports: [A11yModule, FormsModule, RouterLink, FinanceOverviewComponent],
  templateUrl: './admin-analytics.html',
  styleUrl: './admin-analytics.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminAnalyticsComponent {
  readonly month = signal(currentMonthValue());
  readonly analytics = signal<FeeAnalytics | null>(null);
  readonly isLoading = signal(false);
  readonly isExporting = signal(false);
  readonly errorMessage = signal('');
  /** The fee whose collection the admin is asked to confirm. */
  readonly feeToCollect = signal<FeeRecord | null>(null);
  readonly collectingFeeId = signal<string | null>(null);
  /** Index of the month under the pointer or focus. */
  readonly hoveredMonth = signal<number | null>(null);
  readonly hoveredTone = signal<DonutSegment['tone'] | null>(null);
  readonly chart = CHART;
  readonly donutRadius = DONUT_RADIUS;
  readonly lowPercent = LOW_COLLECTION_PERCENT;
  readonly formatCompact = formatCompactRupees;

  readonly monthLabel = computed(() =>
    formatMonth(this.month(), { month: 'long', year: 'numeric' }),
  );
  /** Figures of the chosen month. */
  readonly totals = computed(() => this.analytics()?.trend.at(-1) ?? null);
  readonly hasFees = computed(() => {
    const totals = this.totals();
    return !!totals && totals.collected + totals.pending > 0;
  });
  readonly collectionRate = computed(() => {
    const totals = this.totals();
    return totals ? collectedPercent(totals) : 0;
  });
  readonly trend = computed(() => {
    const months = (this.analytics()?.trend ?? []).map((month) => ({
      ...month,
      expected: month.collected + month.pending,
    }));
    const step = niceStep(Math.max(0, ...months.map(({ expected }) => expected)) / TICK_COUNT);
    const y = (amount: number) =>
      CHART.bottom - (amount / (step * TICK_COUNT)) * (CHART.bottom - CHART.top);
    const slot = (CHART.right - CHART.left) / Math.max(months.length - 1, 1);
    const points = months.map((month, index) => ({
      ...month,
      label: formatMonth(month.month, { month: 'short' }),
      title: formatMonth(month.month, { month: 'long', year: 'numeric' }),
      rate: collectedPercent(month),
      x: CHART.left + index * slot,
      y: y(month.collected),
      expectedY: y(month.expected),
    }));
    const line = points.map((point) => `${point.x},${point.y}`).join(' ');
    return {
      points,
      slot,
      line,
      expectedLine: points.map((point) => `${point.x},${point.expectedY}`).join(' '),
      area: `${CHART.left},${CHART.bottom} ${line} ${CHART.right},${CHART.bottom}`,
      ticks: Array.from({ length: TICK_COUNT + 1 }, (_, index) => ({
        y: y(step * index),
        label: formatCompactRupees(step * index).replace('Rs ', ''),
      })),
    };
  });
  readonly hoveredPoint = computed(() => this.trend().points[this.hoveredMonth() ?? -1] ?? null);
  readonly donut = computed(() => {
    const totals = this.totals();
    return totals ? buildDonut(totals) : [];
  });
  /** The hovered segment, else the paid one. */
  readonly selectedSegment = computed(() =>
    this.donut().find(({ tone }) => tone === (this.hoveredTone() ?? 'paid')),
  );
  /** Best collection first. */
  readonly classes = computed(() =>
    (this.analytics()?.classes ?? [])
      .map((item) => ({
        ...item,
        name: item.name ?? 'No class',
        due: item.collected + item.pending,
        percent: collectedPercent(item),
      }))
      .filter(({ due }) => due > 0)
      .sort((a, b) => b.percent - a.percent),
  );

  private readonly destroyRef = inject(DestroyRef);
  private readonly feesService = inject(AdminFeesService);
  private readonly toaster = inject(ToastService);
  private request?: Subscription;

  constructor() {
    this.loadData();
  }

  onMonthChange(month: string): void {
    if (!isMonthValue(month) || month === this.month()) return;
    this.month.set(month);
    this.analytics.set(null);
    this.loadData();
  }

  loadData(): void {
    this.request?.unsubscribe();
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.request = this.feesService
      .getAnalytics(this.month())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
          this.analytics.set(data);
          this.isLoading.set(false);
        },
        // The error interceptor already shows a toast.
        error: (error: unknown) => {
          this.analytics.set(null);
          this.isLoading.set(false);
          this.errorMessage.set(getHttpErrorMessage(error, 'Unable to load the fee analytics.'));
        },
      });
  }

  askToCollect(fee: FeeRecord): void {
    if (this.balance(fee) > 0) this.feeToCollect.set(fee);
  }

  /** Stays open while the payment is being saved. */
  cancelCollect(): void {
    if (!this.collectingFeeId()) this.feeToCollect.set(null);
  }

  confirmCollect(): void {
    const fee = this.feeToCollect();
    if (!fee || this.collectingFeeId()) return;

    this.collectingFeeId.set(fee.id);
    this.feesService.submitPayment(fee.id, this.balance(fee), 'cash')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.collectingFeeId.set(null);
          this.feeToCollect.set(null);
          this.toaster.success(`Payment collected from ${fee.studentName}.`);
          this.loadData();
        },
        // The balance shown may be outdated, so it is loaded again before another try.
        error: (error: unknown) => {
          this.collectingFeeId.set(null);
          this.feeToCollect.set(null);
          // The error interceptor already shows a toast for failed requests.
          if (!(error instanceof HttpErrorResponse)) {
            this.toaster.error('The payment could not be confirmed. Check the updated balance.');
          }
          this.loadData();
        },
      });
  }

  formatPkr(amount: number): string {
    return `Rs ${amount.toLocaleString('en-PK', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    })}`;
  }

  formatDueDate(value: string | null): string {
    if (!value) return '—';
    const date = new Date(value.includes('T') ? value : `${value}T00:00:00`);
    return Number.isNaN(date.getTime())
      ? value
      : new Intl.DateTimeFormat('en-PK', { day: '2-digit', month: 'short' }).format(date);
  }

  dueStatus(fee: FeeRecord): string {
    if (!fee.dueDate) return fee.status;
    const dueDate = new Date(fee.dueDate.includes('T') ? fee.dueDate : `${fee.dueDate}T00:00:00`);
    if (Number.isNaN(dueDate.getTime())) return fee.status;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const days = Math.ceil((dueDate.getTime() - today.getTime()) / 86_400_000);
    if (fee.status === 'Overdue') return `Late · ${Math.max(1, Math.abs(days))}d`;
    if (days >= 0) return `Due in ${days}d`;
    return fee.status;
  }

  statusClass(fee: FeeRecord): string {
    return fee.status === 'Overdue' ? 'analytics__due--late' : 'analytics__due--soon';
  }

  balance(fee: FeeRecord): number {
    return Math.max(fee.amountDue - fee.amountPaid, 0);
  }

  /** Every student of the month, not only the ones on the page. */
  downloadReport(): void {
    if (this.isExporting() || !this.hasFees()) return;
    this.isExporting.set(true);
    const month = this.month();
    this.feesService
      .getAllFees(month)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isExporting.set(false)),
      )
      .subscribe({
        next: (fees) => {
          downloadCsv(`fees-analytics-${month}.csv`, [
            { header: 'Student', value: (fee) => fee.studentName },
            { header: 'Class', value: (fee) => fee.className },
            { header: 'Due date', value: (fee) => fee.dueDate ?? '' },
            { header: 'Amount due', value: (fee) => fee.amountDue },
            { header: 'Amount paid', value: (fee) => fee.amountPaid },
            { header: 'Balance', value: (fee) => this.balance(fee) },
            { header: 'Status', value: (fee) => fee.status },
          ], fees);
          this.toaster.success('Fee analytics report downloaded.');
        },
        // The error interceptor already shows a toast.
        error: () => undefined,
      });
  }
}

function collectedPercent({ collected, pending }: { collected: number; pending: number }): number {
  const due = collected + pending;
  return due ? Math.round((collected / due) * 100) : 0;
}

function currentMonthValue(): string {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function isMonthValue(value: string): boolean {
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  return !!match && Number(match[2]) >= 1 && Number(match[2]) <= 12;
}
