import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  afterNextRender,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  LEDGER_KIND_LABELS,
  Ledger,
  LedgerEntry,
  LedgerFilters,
  LedgerKind,
  PaymentMethod,
} from '@app/core/models/account.model';
import { FEE_PAYMENT_METHOD_LABELS } from '@app/core/models/fee.model';
import { LedgerService } from '@app/core/services/ledger.service';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { PaginationComponent } from '@app/shared/components/pagination/pagination';
import { createAction } from '@app/shared/utlis/action.util';
import { downloadCsv } from '@app/shared/utlis/csv-export.util';
import { toDateKey } from '@app/shared/utlis/date.util';
import { debounced } from '@app/shared/utlis/debounced.util';
import { loadable } from '@app/shared/utlis/loadable.util';
import { formatPkr } from '@app/shared/utlis/money.util';
import { currentMonth, isMonthValue } from '@app/shared/utlis/month.util';
import { printPage } from '@app/shared/utlis/print.util';

const PAGE_SIZE = 50;

/** First and last day of "2026-12". */
export function monthRange(month: string): { from: string; to: string } {
  const [year, monthNo] = month.split('-').map(Number);
  return { from: `${month}-01`, to: toDateKey(new Date(year, monthNo, 0)) };
}

/** Every rupee that came in and went out, with the balance after it. */
@Component({
  selector: 'app-ledger',
  imports: [DatePipe, RouterLink, LoadStateComponent, PaginationComponent],
  templateUrl: './ledger.html',
  styleUrl: './ledger.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LedgerComponent {
  private readonly ledgerService = inject(LedgerService);
  private readonly injector = inject(Injector);

  readonly kindLabels = LEDGER_KIND_LABELS;
  readonly kinds = Object.entries(LEDGER_KIND_LABELS);
  readonly methodLabels = FEE_PAYMENT_METHOD_LABELS;
  readonly methods = Object.entries(FEE_PAYMENT_METHOD_LABELS);

  readonly from = signal(monthRange(currentMonth()).from);
  readonly to = signal(monthRange(currentMonth()).to);
  /** The month shown; empty for other days. */
  readonly month = computed(() => {
    const month = this.from().slice(0, 7);
    const range = monthRange(month);
    return range.from === this.from() && range.to === this.to() ? month : '';
  });
  readonly kind = signal<LedgerKind | ''>('');
  readonly method = signal<PaymentMethod | ''>('');
  readonly searchText = signal('');
  private readonly search = debounced(this.searchText);
  private readonly filters = computed<LedgerFilters>(() => ({
    from: this.from(),
    to: this.to(),
    kind: this.kind(),
    method: this.method(),
    search: this.search(),
  }));
  readonly isFiltered = computed(() => !!(this.kind() || this.method() || this.search()));
  readonly page = linkedSignal({ source: this.filters, computation: () => 1 });
  readonly ledger = loadable(
    () => this.ledgerService.get({ ...this.filters(), page: this.page(), limit: PAGE_SIZE }),
    'Unable to load the ledger.',
  );
  readonly exporting = createAction();
  /** All entries, only while they are printed. */
  readonly printed = signal<LedgerEntry[] | null>(null);

  protected readonly formatPkr = formatPkr;

  showMonth(month: string): void {
    if (!isMonthValue(month)) return;
    const { from, to } = monthRange(month);
    this.from.set(from);
    this.to.set(to);
  }

  showFrom(date: string): void {
    if (!date) return;
    this.from.set(date);
    if (this.to() < date) this.to.set(date);
  }

  showTo(date: string): void {
    if (!date) return;
    this.to.set(date);
    if (this.from() > date) this.from.set(date);
  }

  download(ledger: Ledger): void {
    this.exporting.run(this.ledgerService.getAll(this.filters()), (entries) =>
      downloadCsv<Partial<LedgerEntry>>(
        `${this.fileName()}.csv`,
        [
          { header: 'Date', value: ({ date }) => date ?? '' },
          { header: 'Type', value: ({ kind }) => (kind ? LEDGER_KIND_LABELS[kind] : '') },
          { header: 'Category', value: ({ category }) => category ?? '' },
          { header: 'For', value: ({ title }) => title ?? '' },
          { header: 'Details', value: ({ detail }) => detail ?? '' },
          {
            header: 'Paid by',
            value: ({ method }) => (method ? FEE_PAYMENT_METHOD_LABELS[method] : ''),
          },
          { header: 'Money in', value: ({ moneyIn }) => moneyIn || '' },
          { header: 'Money out', value: ({ moneyOut }) => moneyOut || '' },
          { header: 'Balance', value: ({ balance }) => balance ?? '' },
        ],
        [
          { date: ledger.from, title: 'Opening balance', balance: ledger.openingBalance },
          ...entries,
          {
            date: ledger.to,
            title: 'Total',
            moneyIn: ledger.totalIn,
            moneyOut: ledger.totalOut,
            balance: ledger.closingBalance,
          },
        ],
      ),
    );
  }

  print(): void {
    this.exporting.run(this.ledgerService.getAll(this.filters()), (entries) => {
      this.printed.set(entries);
      window.addEventListener('afterprint', () => this.printed.set(null), { once: true });
      afterNextRender(() => printPage(this.fileName()), { injector: this.injector });
    });
  }

  private fileName(): string {
    return `ledger-${this.month() || `${this.from()}-to-${this.to()}`}`;
  }
}
