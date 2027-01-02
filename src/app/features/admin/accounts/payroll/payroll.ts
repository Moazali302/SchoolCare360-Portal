import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EMPTY, Observable, catchError, map, switchMap } from 'rxjs';
import {
  PayAdjustment,
  PaymentMethod,
  Payroll,
  PayrollListItem,
  PayslipRow,
} from '@app/core/models/account.model';
import { FEE_PAYMENT_METHOD_LABELS } from '@app/core/models/fee.model';
import { PayrollService } from '@app/core/services/payroll.service';
import { ToastService } from '@app/core/services/toast.service';
import { BadgeComponent } from '@app/shared/components/badge/badge';
import { ConfirmDialogComponent } from '@app/shared/components/confirm-dialog/confirm-dialog';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { createAction } from '@app/shared/utlis/action.util';
import { downloadCsv } from '@app/shared/utlis/csv-export.util';
import { toDateKey } from '@app/shared/utlis/date.util';
import { loadable } from '@app/shared/utlis/loadable.util';
import { formatPkr, isMoneyAmount } from '@app/shared/utlis/money.util';
import { addMonths, currentMonth, isMonthValue } from '@app/shared/utlis/month.util';

type AdjustmentLine = Omit<PayAdjustment, 'amount'> & { amount: number | null };
type Question = 'approve' | 'reopen' | 'pay';

/** The oldest month that still needs something, else the last full month. */
export const monthToOpen = (payrolls: PayrollListItem[]): string =>
  payrolls
    .filter(({ status, people, paidPeople }) => status === 'draft' || paidPeople < people)
    .at(-1)?.month ?? addMonths(currentMonth(), -1);

/** The salaries of one month: worked out, checked, approved and paid. */
@Component({
  selector: 'app-payroll',
  imports: [
    DatePipe,
    FormsModule,
    RouterLink,
    BadgeComponent,
    ConfirmDialogComponent,
    LoadStateComponent,
  ],
  templateUrl: './payroll.html',
  styleUrl: './payroll.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PayrollComponent {
  private readonly payrollService = inject(PayrollService);
  private readonly toaster = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly thisMonth = currentMonth();
  readonly today = toDateKey(new Date());
  readonly methods = Object.entries(FEE_PAYMENT_METHOD_LABELS);
  readonly payrolls = loadable(() => this.payrollService.getAll(), 'Unable to load the payroll.');

  private readonly monthInUrl = toSignal(
    this.route.queryParamMap.pipe(map((params) => params.get('month'))),
    { initialValue: null },
  );
  /** Empty until it is known which month needs attention. */
  readonly month = computed(() => {
    const month = this.monthInUrl();
    if (isMonthValue(month)) return month;
    const payrolls = this.payrolls.data();
    return payrolls ? monthToOpen(payrolls) : '';
  });
  /** The month, when it has a payroll. */
  private readonly madeMonth = computed(
    () => this.payrolls.data()?.find(({ month }) => month === this.month())?.month ?? '',
  );
  readonly payroll = loadable(() => {
    const month = this.madeMonth();
    if (!month) return EMPTY;
    return untracked(() => this.isDraft(month))
      ? this.openDraft(month)
      : this.payrollService.get(month);
  }, 'Unable to load this payroll.');
  /** Not the one of the month before while the next is loading. */
  readonly current = computed(() => {
    const payroll = this.payroll.data();
    return payroll?.month === this.madeMonth() ? payroll : null;
  });
  readonly isMade = computed(() => !!this.madeMonth());
  readonly undecidedDays = computed(
    () => this.current()?.payslips.reduce((sum, slip) => sum + slip.undecidedDays, 0) ?? 0,
  );
  readonly paidPeople = computed(
    () => this.current()?.payslips.filter(({ payment }) => payment).length ?? 0,
  );
  readonly action = createAction();
  readonly question = signal<Question | null>(null);

  // ---------- Paying ----------

  readonly unpaid = computed(
    () =>
      (this.current()?.status === 'approved' &&
        this.current()?.payslips.filter(({ payment }) => !payment)) ||
      [],
  );
  /** Everybody who is not paid, until the admin picks some of them. */
  readonly selected = linkedSignal(() => new Set(this.unpaid().map(({ id }) => id)));
  readonly toPay = computed(() => this.unpaid().filter(({ id }) => this.selected().has(id)));
  readonly payTotal = computed(() => this.toPay().reduce((sum, { net }) => sum + net, 0));
  readonly method = signal<PaymentMethod>('bank_transfer');
  readonly paidOn = signal(this.today);
  readonly reference = signal('');
  readonly payProblem = computed(() => {
    const without = this.toPay().filter(({ hasBankAccount }) => !hasBankAccount);
    if (this.method() === 'bank_transfer' && without.length) {
      const names = without.slice(0, 3).map(({ name }) => name);
      const more = without.length - names.length;
      return `No bank account saved for ${names.join(', ')}${more ? ` and ${more} more` : ''}. Add it on the staff page, or pay them another way.`;
    }
    if (!this.paidOn() || this.paidOn() > this.today) return 'Choose the day, up to today.';
    return '';
  });
  readonly cancelling = signal<PayslipRow | null>(null);

  // ---------- Changing a draft ----------

  readonly editing = signal<PayslipRow | null>(null);
  readonly deductedDays = signal<number | null>(null);
  readonly advance = signal<number | null>(null);
  readonly lines = signal<AdjustmentLine[]>([]);
  readonly note = signal('');
  readonly editProblem = computed(() => {
    const days = this.deductedDays();
    if (days !== null && (days < 0 || days > 31 || !Number.isInteger(days * 2))) {
      return 'Days can be 0 to 31, also with a half such as 1.5.';
    }
    const advance = this.advance();
    if (advance !== null && advance !== 0 && !isMoneyAmount(advance)) return 'Check the advance.';
    if (this.lines().some(({ label }) => label.trim().length < 2)) return 'Name every line.';
    if (this.lines().some(({ amount }) => !isMoneyAmount(amount))) {
      return 'Enter an amount in every line.';
    }
    return '';
  });

  protected readonly formatPkr = formatPkr;

  constructor() {
    // A question about one month must not be answered for another.
    effect(() => {
      this.month();
      this.question.set(null);
      this.editing.set(null);
      this.cancelling.set(null);
    });
  }

  openMonth(month: string): void {
    if (!isMonthValue(month) || month > this.thisMonth) return;
    void this.router.navigate([], { relativeTo: this.route, queryParams: { month } });
  }

  generate(): void {
    this.change(this.payrollService.generate(this.month()));
  }

  recalculate(): void {
    this.change(this.payrollService.recalculate(this.month()), 'Salaries calculated again.');
  }

  approve(): void {
    this.change(this.payrollService.approve(this.month()), 'Payroll approved. It can be paid now.');
  }

  reopen(): void {
    const month = this.month();
    this.change(this.payrollService.reopen(month).pipe(switchMap(() => this.openDraft(month))));
  }

  toggle(id: number): void {
    this.selected.update((selected) => {
      const next = new Set(selected);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  toggleAll(): void {
    const isAll = this.toPay().length === this.unpaid().length;
    this.selected.set(new Set(isAll ? [] : this.unpaid().map(({ id }) => id)));
  }

  pay(): void {
    if (this.payProblem() || !this.toPay().length) return;
    this.action.run(
      this.payrollService.pay({
        payslipIds: this.toPay().map(({ id }) => id),
        method: this.method(),
        paidOn: this.paidOn(),
        reference: this.reference().trim() || undefined,
      }),
      ({ paid }) => {
        this.question.set(null);
        this.reference.set('');
        this.reload();
        this.toaster.success(
          `${paid} ${paid === 1 ? 'salary' : 'salaries'} paid. The slips are on their way.`,
        );
      },
    );
  }

  cancelPayment({ payment }: PayslipRow): void {
    if (!payment) return;
    this.action.run(this.payrollService.cancelPayment(payment.id), () => {
      this.cancelling.set(null);
      this.reload();
    });
  }

  email({ id, email }: PayslipRow): void {
    this.action.run(this.payrollService.emailSlip(id), () => {
      this.toaster.success(`Salary slip sent to ${email}.`);
      this.payroll.load();
    });
  }

  edit(slip: PayslipRow): void {
    this.deductedDays.set(slip.deductedDaysSet);
    this.advance.set(slip.advanceDeductionSet);
    this.lines.set(slip.adjustments);
    this.note.set(slip.note ?? '');
    this.editing.set(slip);
  }

  addLine(kind: PayAdjustment['kind']): void {
    this.lines.update((lines) => [...lines, { kind, label: '', amount: null }]);
  }

  changeLine(index: number, change: Partial<AdjustmentLine>): void {
    this.lines.update((lines) =>
      lines.map((line, i) => (i === index ? { ...line, ...change } : line)),
    );
  }

  removeLine(index: number): void {
    this.lines.update((lines) => lines.filter((_, i) => i !== index));
  }

  saveEdit(slip: PayslipRow): void {
    if (this.editProblem()) return;
    this.change(
      this.payrollService.updatePayslip(slip.id, {
        deductedDays: this.deductedDays(),
        advanceDeduction: this.advance(),
        adjustments: this.lines().map(({ kind, label, amount }) => ({
          kind,
          label: label.trim(),
          amount: amount ?? 0,
        })),
        note: this.note().trim() || undefined,
      }),
    );
  }

  download({ month, payslips }: Payroll): void {
    downloadCsv(
      `payroll-${month}.csv`,
      [
        { header: 'Name', value: (slip) => slip.name },
        { header: 'Job', value: (slip) => slip.designation },
        { header: 'Monthly salary', value: (slip) => slip.monthlySalary },
        { header: 'Absent days', value: (slip) => slip.absentDays },
        { header: 'Late arrivals', value: (slip) => slip.lateCount },
        { header: 'Unpaid leave', value: (slip) => slip.unpaidLeaveDays },
        { header: 'Days deducted', value: (slip) => slip.deductedDays },
        { header: 'Gross', value: (slip) => slip.gross },
        { header: 'Deductions', value: (slip) => slip.totalDeductions },
        { header: 'Net salary', value: (slip) => slip.net },
        { header: 'Paid on', value: (slip) => slip.payment?.paidOn ?? '' },
        { header: 'Paid by', value: (slip) => slip.payment?.methodName ?? '' },
        { header: 'Transaction number', value: (slip) => slip.payment?.reference ?? '' },
      ],
      payslips,
    );
  }

  private isDraft(month: string): boolean {
    return !!this.payrolls
      .data()
      ?.some((payroll) => payroll.month === month && payroll.status === 'draft');
  }

  /**
   * A draft is worked out again, so salaries, allowances and advances changed
   * since then count. If that fails, the last one shows next to the error.
   */
  private openDraft(month: string): Observable<Payroll> {
    return this.payrollService
      .recalculate(month)
      .pipe(catchError(() => this.payrollService.get(month)));
  }

  private change(request: Observable<Payroll>, message?: string): void {
    this.action.run(request, (payroll) => {
      this.payroll.set(payroll);
      this.payrolls.load();
      this.question.set(null);
      this.editing.set(null);
      if (message) this.toaster.success(message);
    });
  }

  private reload(): void {
    this.payroll.load();
    this.payrolls.load();
  }
}
