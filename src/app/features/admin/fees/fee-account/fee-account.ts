import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable, Subscription, distinctUntilChanged, finalize, map } from 'rxjs';
import {
  FEE_CHARGE_KIND_LABELS,
  FEE_PAYMENT_METHOD_LABELS,
  FeeAccount,
  FeeChargeLine,
  FeePaymentResult,
  feeBalance,
} from '@app/core/models/fee.model';
import { AdminFeesService } from '@app/core/services/admin-fees.service';
import { ConfirmDialogComponent } from '@app/shared/components/confirm-dialog/confirm-dialog';
import { FeeStatusComponent } from '@app/shared/components/fee-status/fee-status';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import { formatAmount, formatPkr } from '@app/shared/utlis/money.util';
import { billableMonths, classTitle, monthName } from '../fees.util';
import { PaymentFormComponent } from '../payment-form/payment-form';

/** One student's bill of a month: its lines, payments and earlier months. */
@Component({
  selector: 'app-fee-account',
  imports: [DatePipe, RouterLink, ConfirmDialogComponent, FeeStatusComponent, PaymentFormComponent],
  templateUrl: './fee-account.html',
  styleUrl: './fee-account.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FeeAccountComponent {
  private readonly feesService = inject(AdminFeesService);
  private readonly destroyRef = inject(DestroyRef);

  readonly account = signal<FeeAccount | null>(null);
  readonly errorMessage = signal('');
  /** A charge or payment is being changed. */
  readonly isBusy = signal(false);
  /** The payment saved last on this visit, shown with its undo. */
  readonly lastPayment = signal<FeePaymentResult | null>(null);
  readonly paymentToCancel = signal<FeeAccount['payments'][number] | null>(null);

  readonly fee = computed(() => this.account()?.fee ?? null);
  readonly balance = computed(() => {
    const fee = this.fee();
    return fee ? feeBalance(fee) : 0;
  });
  readonly billMonth = computed(() => monthName(this.fee()?.month ?? billableMonths()[0]));
  /** Preselects this student, and this month while its bill can still change. */
  readonly chargeParams = computed(() => {
    const fee = this.fee();
    return {
      student: fee?.studentId,
      class: fee?.classId,
      month: billableMonths().find((month) => month === fee?.month && fee.status !== 'Moved'),
    };
  });

  protected readonly formatPkr = formatPkr;
  protected readonly formatAmount = formatAmount;
  protected readonly monthName = monthName;
  protected readonly classTitle = classTitle;
  protected readonly kindLabels = FEE_CHARGE_KIND_LABELS;
  protected readonly methodLabels = FEE_PAYMENT_METHOD_LABELS;
  protected readonly feeBalance = feeBalance;

  private feeId = '';
  private request?: Subscription;

  constructor() {
    // The page stays open when a link leads to another month's bill.
    inject(ActivatedRoute)
      .paramMap.pipe(
        map((params) => params.get('feeId') ?? ''),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((feeId) => {
        this.feeId = feeId;
        this.account.set(null);
        this.lastPayment.set(null);
        this.load();
      });
  }

  load(): void {
    this.request?.unsubscribe();
    this.errorMessage.set('');
    this.request = this.feesService
      .getAccount(this.feeId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (account) => this.account.set(account),
        error: (error: unknown) => {
          this.account.set(null);
          this.errorMessage.set(getHttpErrorMessage(error, 'Unable to load this fee account.'));
        },
      });
  }

  onPaid(result: FeePaymentResult): void {
    this.lastPayment.set(result);
    this.load();
  }

  toggleCharge({ id, isRemoved }: FeeChargeLine): void {
    this.change(this.feesService.setChargeRemoved(id, !isRemoved));
  }

  cancelPayment(id: string): void {
    this.change(this.feesService.cancelPayment(id));
  }

  /** Runs a change, then shows the bill as it is now, also after a refusal. */
  private change(request: Observable<unknown>): void {
    if (this.isBusy()) return;
    this.isBusy.set(true);
    request
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.isBusy.set(false);
          this.paymentToCancel.set(null);
          this.load();
        }),
      )
      // The error interceptor already shows the message.
      .subscribe({ next: () => this.lastPayment.set(null), error: () => undefined });
  }
}
