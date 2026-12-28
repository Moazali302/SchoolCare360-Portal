import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subject, Subscription, debounceTime, distinctUntilChanged, finalize } from 'rxjs';
import {
  FEE_STATUS_LABELS,
  FeePaymentResult,
  FeeRecord,
  FeeStatus,
  FeeSummary,
  feeBalance,
} from '@app/core/models/fee.model';
import { AdminFeesService } from '@app/core/services/admin-fees.service';
import { FeeStatusComponent } from '@app/shared/components/fee-status/fee-status';
import { PaginationComponent } from '@app/shared/components/pagination/pagination';
import { downloadCsv } from '@app/shared/utlis/csv-export.util';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import { formatAmount, formatPkr } from '@app/shared/utlis/money.util';
import { currentMonth, isMonthValue } from '@app/shared/utlis/month.util';
import { formatMonth } from '../admin-dashboard/dashboard-charts.util';
import { billableMonths, classTitle, monthName } from './fees.util';
import { PaymentFormComponent } from './payment-form/payment-form';

const PAGE_SIZE = 20;
const FILTERS: (FeeStatus | '')[] = ['', 'Pending', 'Overdue', 'Partial', 'Paid', 'Moved'];

@Component({
  selector: 'app-admin-fees',
  imports: [
    DatePipe,
    FormsModule,
    RouterLink,
    FeeStatusComponent,
    PaginationComponent,
    PaymentFormComponent,
  ],
  templateUrl: './admin-fees.html',
  styleUrl: './admin-fees.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminFeesComponent {
  private readonly feesService = inject(AdminFeesService);
  private readonly destroyRef = inject(DestroyRef);

  /** The dashboard links to a month with `?month=YYYY-MM`. */
  readonly month = signal(linkedMonth(inject(ActivatedRoute)));
  readonly searchTerm = signal('');
  readonly statusFilter = signal<FeeStatus | ''>('');
  readonly page = signal(1);
  readonly pageSize = PAGE_SIZE;

  readonly fees = signal<FeeRecord[]>([]);
  readonly total = signal(0);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly summary = signal<FeeSummary | null>(null);
  readonly summaryError = signal('');
  readonly isExporting = signal(false);

  /** The fee whose part payment is being entered. */
  readonly partFee = signal<FeeRecord | null>(null);
  /** A payment is being saved or taken back. */
  readonly isBusy = signal(false);
  /** What was just recorded, until the next action. */
  readonly lastPayment = signal<{ id: string; message: string } | null>(null);

  readonly monthLabel = computed(() =>
    formatMonth(this.month(), { month: 'long', year: 'numeric' }),
  );
  readonly rows = computed(() =>
    this.fees().map((fee) => {
      const monthlyFee = fee.baseFee - fee.discount;
      return {
        fee,
        monthlyFee: formatAmount(monthlyFee),
        extras: formatAmount(fee.amountDue - monthlyFee),
        total: formatAmount(fee.amountDue),
        paid: formatAmount(fee.amountPaid),
        balance: formatAmount(feeBalance(fee)),
        isOpen: fee.status !== 'Paid' && fee.status !== 'Moved',
      };
    }),
  );
  readonly stats = computed(() => {
    const summary = this.summary();
    if (!summary) return null;
    const { billed, collected, pending, vouchersSent, statusCounts: counts } = summary;
    const students = countAll(counts);
    const openStudents = counts.Pending + counts.Overdue + counts.Partial;
    const moved = Math.max(billed - collected - pending, 0);
    return [
      {
        label: 'Revenue this month',
        value: formatPkr(collected),
        note: `${billed ? Math.round((collected / billed) * 100) : 0}% of the total billed`,
      },
      {
        label: 'Total billed',
        value: formatPkr(billed),
        note: `${vouchersSent} of ${students} vouchers generated`,
      },
      {
        label: 'Remaining',
        value: formatPkr(pending),
        note: moved
          ? `${formatPkr(moved)} moved to a later voucher`
          : `From ${openStudents} student${openStudents === 1 ? '' : 's'}`,
        isAlert: !moved && openStudents > 0,
      },
      {
        label: 'Paid in full',
        value: `${counts.Paid} of ${students}`,
        note: `${counts.Partial} part paid, ${counts.Pending + counts.Overdue} unpaid`,
      },
    ];
  });
  /** Moved is only offered when a balance has moved. */
  readonly filters = computed(() => {
    const counts = this.summary()?.statusCounts;
    return FILTERS.filter((value) => value !== 'Moved' || counts?.Moved).map((value) => ({
      value,
      label: value ? FEE_STATUS_LABELS[value] : 'All',
      count: counts && (value ? counts[value] : countAll(counts)),
    }));
  });
  /** Next month's vouchers once this month's are out. */
  readonly voucherMonth = computed(() => {
    const [current, next] = billableMonths();
    const isDone = this.month() === current && !!this.summary()?.vouchersSent;
    return isDone || this.month() === next ? next : current;
  });

  protected readonly monthName = monthName;
  protected readonly classTitle = classTitle;

  private readonly partPanel = viewChild<ElementRef<HTMLElement>>('partPanel');
  private readonly searchChanges = new Subject<string>();
  private listRequest?: Subscription;
  private summaryRequest?: Subscription;

  constructor() {
    this.searchChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe(() => this.goToPage(1));
    // The panel is above the list, which can be scrolled far down.
    effect(() => {
      if (this.partFee()) this.partPanel()?.nativeElement.focus();
    });
    this.reload();
  }

  reload(): void {
    this.loadSummary();
    this.loadFees();
  }

  loadSummary(): void {
    this.summaryRequest?.unsubscribe();
    this.summaryError.set('');
    this.summaryRequest = this.feesService
      .getSummary(this.month())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => this.summary.set(data),
        error: (error: unknown) => {
          this.summary.set(null);
          this.summaryError.set(getHttpErrorMessage(error, 'Unable to load the fee summary.'));
        },
      });
  }

  loadFees(): void {
    this.listRequest?.unsubscribe();
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.listRequest = this.feesService
      .getFees({
        month: this.month(),
        ...this.activeFilters(),
        page: this.page(),
        limit: PAGE_SIZE,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: ({ data }) => {
          // The last row of a page can leave the filter once it is paid.
          if (!data.items.length && data.total && this.page() > 1) {
            this.goToPage(data.totalPages);
            return;
          }
          this.fees.set(data.items);
          this.total.set(data.total);
        },
        error: (error: unknown) => {
          this.fees.set([]);
          this.total.set(0);
          this.errorMessage.set(getHttpErrorMessage(error, 'Unable to load the fees.'));
        },
      });
  }

  changeMonth(month: string): void {
    if (!isMonthValue(month) || month === this.month()) return;
    this.month.set(month);
    this.page.set(1);
    this.statusFilter.set('');
    this.summary.set(null);
    this.partFee.set(null);
    this.lastPayment.set(null);
    this.reload();
  }

  changeSearch(search: string): void {
    this.searchTerm.set(search);
    this.searchChanges.next(search.trim());
  }

  changeStatus(status: FeeStatus | ''): void {
    this.statusFilter.set(status);
    this.goToPage(1);
  }

  goToPage(page: number): void {
    this.page.set(page);
    this.loadFees();
  }

  askPart(fee: FeeRecord): void {
    this.lastPayment.set(null);
    this.partFee.set(fee);
  }

  markPaid(fee: FeeRecord): void {
    if (this.isBusy()) return;
    this.isBusy.set(true);
    this.feesService
      .submitPayment(fee.id, feeBalance(fee), 'cash')
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isBusy.set(false)),
      )
      .subscribe({
        next: ({ data }) => this.onPaid(data),
        // The balance shown may be outdated. The error interceptor shows the message.
        error: () => this.reload(),
      });
  }

  onPaid({ fee, payment }: FeePaymentResult): void {
    const received = `${formatPkr(payment.amount)} received from ${fee.studentName}`;
    this.lastPayment.set({
      id: payment.id,
      message:
        fee.status === 'Paid'
          ? `${received}. The bill is now Paid.`
          : `${received}. ${formatPkr(feeBalance(fee))} is left for the next voucher.`,
    });
    this.partFee.set(null);
    this.reload();
  }

  undoLastPayment(): void {
    const payment = this.lastPayment();
    if (!payment || this.isBusy()) return;
    this.isBusy.set(true);
    this.feesService
      .cancelPayment(payment.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isBusy.set(false)),
      )
      .subscribe({
        next: () => {
          this.lastPayment.set(null);
          this.reload();
        },
        error: () => this.reload(),
      });
  }

  /** Every matching fee, not only the ones on the page. */
  exportFees(): void {
    if (this.isExporting()) return;
    this.isExporting.set(true);
    const month = this.month();
    this.feesService
      .getAllFees(month, this.activeFilters())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isExporting.set(false)),
      )
      .subscribe({
        next: (fees) =>
          downloadCsv(
            `fees-${month}.csv`,
            [
              { header: 'Student', value: (fee) => fee.studentName },
              { header: 'Class', value: (fee) => fee.className },
              { header: 'Voucher', value: (fee) => fee.voucherNo ?? '' },
              { header: 'Monthly fee', value: (fee) => fee.baseFee - fee.discount },
              { header: 'Total', value: (fee) => fee.amountDue },
              { header: 'Paid', value: (fee) => fee.amountPaid },
              { header: 'Remaining', value: feeBalance },
              { header: 'Due date', value: (fee) => fee.dueDate ?? '' },
              { header: 'Status', value: (fee) => FEE_STATUS_LABELS[fee.status] },
            ],
            fees,
          ),
        error: () => undefined,
      });
  }

  private activeFilters() {
    return { status: this.statusFilter(), search: this.searchTerm().trim() };
  }
}

const countAll = (counts: Record<FeeStatus, number>): number =>
  Object.values(counts).reduce((sum, count) => sum + count, 0);

function linkedMonth(route: ActivatedRoute): string {
  const month = route.snapshot.queryParamMap.get('month');
  return isMonthValue(month) ? month : currentMonth();
}
