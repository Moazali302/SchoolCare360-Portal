import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import {
  FEE_PAYMENT_METHOD_LABELS,
  FeePaymentMethod,
  FeePaymentResult,
  FeeRecord,
  feeBalance,
} from '@app/core/models/fee.model';
import { AdminFeesService } from '@app/core/services/admin-fees.service';
import {
  SegmentOption,
  SegmentedControlComponent,
} from '@app/shared/components/segmented-control/segmented-control';
import { toDateKey } from '@app/shared/utlis/date.util';
import { formatPkr, isMoneyAmount } from '@app/shared/utlis/money.util';

type PaymentWay = 'full' | 'part';

/** Records a payment for one bill: the whole balance or a part of it. */
@Component({
  selector: 'app-payment-form',
  imports: [FormsModule, SegmentedControlComponent],
  templateUrl: './payment-form.html',
  styleUrl: './payment-form.scss',
  host: { '[class.is-inline]': 'partOnly()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaymentFormComponent {
  private readonly feesService = inject(AdminFeesService);
  private readonly destroyRef = inject(DestroyRef);

  readonly fee = input.required<FeeRecord>();
  /** Fields in one row, without the choice to pay in full. */
  readonly partOnly = input(false);
  readonly saved = output<FeePaymentResult>();

  readonly ways: SegmentOption<PaymentWay>[] = [
    { value: 'full', label: 'Paid in full' },
    { value: 'part', label: 'Part payment' },
  ];
  readonly methods = Object.entries(FEE_PAYMENT_METHOD_LABELS);
  readonly today = toDateKey(new Date());

  readonly way = signal<PaymentWay>('full');
  readonly amount = linkedSignal<FeeRecord, number | null>({
    source: this.fee,
    computation: () => null,
  });
  readonly method = signal<FeePaymentMethod>('cash');
  readonly receivedOn = signal(this.today);
  readonly isSaving = signal(false);

  readonly isPart = computed(() => this.partOnly() || this.way() === 'part');
  readonly balance = computed(() => feeBalance(this.fee()));
  readonly paying = computed(() => (this.isPart() ? this.amount() : this.balance()));
  /** Null while the amount cannot be saved. */
  readonly remaining = computed(() => {
    const paying = this.paying();
    return isMoneyAmount(paying) && paying <= this.balance()
      ? Math.round((this.balance() - paying) * 100) / 100
      : null;
  });
  readonly note = computed(() => {
    const paying = this.paying();
    const remaining = this.remaining();
    if (!this.receivedOn() || this.receivedOn() > this.today) {
      return 'Choose the day you received it, up to today.';
    }
    if (paying === null || paying <= 0)
      return `Enter the amount. ${formatPkr(this.balance())} is remaining.`;
    if (paying > this.balance()) return `Only ${formatPkr(this.balance())} is remaining.`;
    if (remaining === null) return 'Use no more than 2 decimal places.';
    return remaining
      ? `${formatPkr(remaining)} will be left for the next voucher.`
      : 'The student will see Paid.';
  });
  readonly canSave = computed(
    () =>
      this.remaining() !== null &&
      !!this.receivedOn() &&
      this.receivedOn() <= this.today &&
      !this.isSaving(),
  );

  protected readonly formatPkr = formatPkr;

  save(): void {
    const amount = this.paying();
    if (!this.canSave() || amount === null) return;
    this.isSaving.set(true);
    this.feesService
      .submitPayment(this.fee().id, amount, this.method(), this.receivedOn())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      // The error interceptor already shows the message.
      .subscribe({ next: ({ data }) => this.saved.emit(data), error: () => undefined });
  }
}
