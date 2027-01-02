import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { LedgerService } from '@app/core/services/ledger.service';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { loadable } from '@app/shared/utlis/loadable.util';
import { formatPkr } from '@app/shared/utlis/money.util';
import { formatCompactRupees, niceStep } from '../admin-dashboard/dashboard-charts.util';

const TICK_COUNT = 4;

/** Everything that came in and went out around one month, next to the fees. */
@Component({
  selector: 'app-finance-overview',
  imports: [DatePipe, RouterLink, LoadStateComponent],
  templateUrl: './finance-overview.html',
  styleUrl: './finance-overview.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinanceOverviewComponent {
  private readonly ledgerService = inject(LedgerService);
  /** "2026-12" */
  readonly month = input.required<string>();

  readonly summary = loadable(
    () => this.ledgerService.getSummary(this.month()),
    'Unable to load income and spending.',
  );
  readonly chart = computed(() => {
    const months = (this.summary.data()?.trend ?? []).map((month) => {
      const spent = month.salaries + month.advances + month.expenses;
      return { ...month, spent, left: month.income - spent };
    });
    const top = Math.max(0, ...months.flatMap(({ income, spent }) => [income, spent]));
    const step = niceStep(top / TICK_COUNT);
    const height = (amount: number) => (amount / (step * TICK_COUNT)) * 100;
    return {
      months: months.map((month) => ({
        ...month,
        incomeHeight: height(month.income),
        spentHeight: height(month.spent),
      })),
      ticks: Array.from({ length: TICK_COUNT + 1 }, (_, index) => ({
        label: formatCompactRupees(index * step),
        position: (index / TICK_COUNT) * 100,
      })),
    };
  });
  /** The chosen month; the last one of the chart. */
  readonly current = computed(() => this.chart().months.at(-1) ?? null);
  readonly categories = computed(() => {
    const categories = this.summary.data()?.categories ?? [];
    const top = Math.max(1, ...categories.map(({ amount }) => amount));
    return categories.map((category) => ({ ...category, width: (category.amount / top) * 100 }));
  });

  protected readonly formatPkr = formatPkr;
}
