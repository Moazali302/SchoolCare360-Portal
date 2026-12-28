import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, finalize, map, of, startWith, switchMap } from 'rxjs';
import {
  FEE_AMOUNT_MAX,
  FEE_CHARGE_TITLE_MAX_LENGTH,
  GenerateVouchersPayload,
  VoucherAmounts,
  VoucherPreview,
} from '@app/core/models/fee.model';
import { AdminFeesService } from '@app/core/services/admin-fees.service';
import { AdminStudentsService } from '@app/core/services/admin-students.service';
import { PaginationComponent } from '@app/shared/components/pagination/pagination';
import { toDateKey } from '@app/shared/utlis/date.util';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import { formatAmount, formatPkr, isMoneyAmount } from '@app/shared/utlis/money.util';
import { FeeOption, billableMonths, loadClassOptions, monthName } from '../fees.util';

const PAGE_SIZE = 20;
const PAY_BY_DAY = '10';
/** Days to pay when the voucher comes out after the usual day. */
const LATE_VOUCHER_DAYS = 7;

interface PreviewState {
  preview: VoucherPreview | null;
  error: string;
}

/** Makes the vouchers of a month for every student, or one class. */
@Component({
  selector: 'app-fee-vouchers',
  imports: [FormsModule, RouterLink, PaginationComponent],
  templateUrl: './fee-vouchers.html',
  styleUrl: './fee-vouchers.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FeeVouchersComponent {
  private readonly feesService = inject(AdminFeesService);
  private readonly destroyRef = inject(DestroyRef);

  readonly pageSize = PAGE_SIZE;
  readonly titleMaxLength = FEE_CHARGE_TITLE_MAX_LENGTH;
  readonly months = billableMonths();

  readonly month = signal(linkedMonth(inject(ActivatedRoute), this.months));
  readonly issueDate = linkedSignal(() => defaultDates(this.month()).issueDate);
  readonly dueDate = linkedSignal(() => defaultDates(this.month()).dueDate);
  readonly classId = signal('');
  readonly extraTitle = signal('');
  readonly extraAmount = signal<number | null>(null);
  readonly includeDues = signal(true);
  readonly isSaving = signal(false);

  readonly page = linkedSignal({
    source: () => [this.month(), this.classId()],
    computation: () => 1,
  });
  /** Raised to load the preview again. */
  private readonly version = signal(0);

  readonly classes = toSignal(
    loadClassOptions(inject(AdminStudentsService)).pipe(catchError(() => of<FeeOption[]>([]))),
    { initialValue: [] },
  );
  private readonly state = toSignal(
    toObservable(
      computed(() => ({
        month: this.month(),
        class_id: this.classId(),
        page: this.page(),
        limit: PAGE_SIZE,
        version: this.version(),
      })),
    ).pipe(
      switchMap(({ version: _version, ...query }) =>
        this.feesService.previewVouchers(query).pipe(
          map(({ data }): PreviewState => ({ preview: data, error: '' })),
          startWith(null),
          catchError((error: unknown) =>
            of({
              preview: null,
              error: getHttpErrorMessage(error, 'Unable to load the voucher preview.'),
            }),
          ),
        ),
      ),
    ),
    { initialValue: null },
  );
  readonly isLoading = computed(() => !this.state());
  readonly errorMessage = computed(() => this.state()?.error ?? '');
  /** Keeps the last rows while the next ones load. */
  readonly preview = linkedSignal<PreviewState | null, VoucherPreview | null>({
    source: this.state,
    computation: (state, previous) => (state ? state.preview : (previous?.value ?? null)),
  });

  private readonly extra = computed(() => {
    const amount = this.extraAmount();
    return isMoneyAmount(amount) ? amount : 0;
  });
  readonly rows = computed(() =>
    (this.preview()?.items ?? []).map((row) => ({
      id: row.studentId,
      name: row.studentName,
      className: row.className ?? 'No class',
      fee: formatAmount(row.fee),
      dues: formatAmount(this.includeDues() ? row.dues : 0),
      hasDues: this.includeDues() && row.dues > 0,
      charges: formatAmount(row.charges + this.extra()),
      total: formatAmount(this.totalOf(row, 1)),
    })),
  );
  readonly grandTotal = computed(() => {
    const preview = this.preview();
    return preview ? this.totalOf(preview.totals, preview.total) : 0;
  });
  /** What keeps the vouchers from being generated; empty when nothing does. */
  readonly problem = computed(() => {
    const amount = this.extraAmount();
    if (!this.issueDate() || !this.dueDate()) return 'Choose both dates.';
    if (this.dueDate() < this.issueDate()) return 'Pay by cannot be before the voucher comes out.';
    if (amount !== null && (!isMoneyAmount(amount) || amount > FEE_AMOUNT_MAX)) {
      return 'Enter a valid amount for the extra charge, or leave it empty.';
    }
    if (!!this.extraTitle().trim() !== (amount !== null)) {
      return 'The extra charge needs a name and an amount.';
    }
    return '';
  });
  private readonly payload = computed((): GenerateVouchersPayload => {
    const amount = this.extraAmount();
    return {
      month: this.month(),
      issue_date: this.issueDate(),
      due_date: this.dueDate(),
      ...(this.classId() ? { class_id: this.classId() } : {}),
      include_dues: this.includeDues(),
      ...(amount !== null ? { extra: { title: this.extraTitle().trim(), amount } } : {}),
    };
  });
  /** How many were just generated; any change to the form asks again. */
  readonly generated = linkedSignal<GenerateVouchersPayload, number | null>({
    source: this.payload,
    computation: () => null,
  });

  protected readonly formatPkr = formatPkr;
  protected readonly monthName = monthName;

  reload(): void {
    this.version.update((version) => version + 1);
  }

  generate(): void {
    if (this.problem() || this.isSaving() || this.generated() || !this.preview()?.total) return;
    this.isSaving.set(true);
    this.feesService
      .generateVouchers(this.payload())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: ({ data }) => {
          // It is on the bills now; sending it again would charge it twice.
          this.extraTitle.set('');
          this.extraAmount.set(null);
          this.generated.set(data.generated);
          this.reload();
        },
        // The error interceptor already shows the message.
        error: () => undefined,
      });
  }

  /** `students` is how many the amounts are added up for. */
  private totalOf({ fee, dues, charges }: VoucherAmounts, students: number): number {
    return fee + (this.includeDues() ? dues : 0) + charges + this.extra() * students;
  }
}

function linkedMonth(route: ActivatedRoute, months: string[]): string {
  const linked = route.snapshot.queryParamMap.get('month');
  return months.find((month) => month === linked) ?? months[0];
}

/** From the 1st to the 10th, or from today when those days have passed. */
function defaultDates(month: string): { issueDate: string; dueDate: string } {
  const now = new Date();
  const today = toDateKey(now);
  const firstDay = `${month}-01`;
  const issueDate = firstDay > today ? firstDay : today;
  const usualDate = `${month}-${PAY_BY_DAY}`;
  const lateDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + LATE_VOUCHER_DAYS);
  return { issueDate, dueDate: usualDate > issueDate ? usualDate : toDateKey(lateDate) };
}
