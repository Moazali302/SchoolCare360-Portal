import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FamilyPaymentResult } from '@app/core/models/family.model';
import { FEE_PAYMENT_METHOD_LABELS, FeePaymentMethod } from '@app/core/models/fee.model';
import { FamiliesService } from '@app/core/services/families.service';
import { ToastService } from '@app/core/services/toast.service';
import { BadgeComponent } from '@app/shared/components/badge/badge';
import { ConfirmDialogComponent } from '@app/shared/components/confirm-dialog/confirm-dialog';
import { FeeStatusComponent } from '@app/shared/components/fee-status/fee-status';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { createAction } from '@app/shared/utlis/action.util';
import { toDateKey } from '@app/shared/utlis/date.util';
import { loadable } from '@app/shared/utlis/loadable.util';
import { formatPkr, isMoneyAmount } from '@app/shared/utlis/money.util';
import { monthName } from '@app/shared/utlis/month.util';

/** The open bills of a family, paid with one amount. */
@Component({
  selector: 'app-family-detail',
  imports: [
    DatePipe,
    FormsModule,
    RouterLink,
    BadgeComponent,
    ConfirmDialogComponent,
    FeeStatusComponent,
    LoadStateComponent,
  ],
  templateUrl: './family-detail.html',
  styleUrl: './family-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FamilyDetailComponent {
  private readonly familiesService = inject(FamiliesService);
  private readonly toaster = inject(ToastService);
  private readonly router = inject(Router);

  readonly familyId = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
  readonly family = loadable(
    () => this.familiesService.get(this.familyId),
    'Unable to load this family.',
  );
  readonly methods = Object.entries(FEE_PAYMENT_METHOD_LABELS);
  readonly today = toDateKey(new Date());

  /** The whole balance until another amount is typed. */
  readonly amount = linkedSignal<number | null>(() => this.family.data()?.balance || null);
  readonly method = signal<FeePaymentMethod>('cash');
  readonly receivedOn = signal(this.today);
  readonly paying = createAction();
  /** What the last payment was split into. */
  readonly paid = signal<{ name: string; amount: number }[] | null>(null);
  readonly problem = computed(() => {
    const amount = this.amount();
    const balance = this.family.data()?.balance ?? 0;
    if (!isMoneyAmount(amount)) return 'Enter the amount, with no more than 2 decimal places.';
    if (amount > balance) return `Only ${formatPkr(balance)} is remaining.`;
    if (!this.receivedOn() || this.receivedOn() > this.today) {
      return 'Choose the day you received it, up to today.';
    }
    return '';
  });

  readonly isConfirmingDelete = signal(false);
  readonly deleting = createAction();

  protected readonly formatPkr = formatPkr;
  protected readonly monthName = monthName;

  pay(): void {
    const amount = this.amount();
    if (this.problem() || amount === null) return;
    this.paying.run(
      this.familiesService.pay(this.familyId, {
        amount,
        method: this.method(),
        received_on: this.receivedOn(),
      }),
      (result) => {
        this.paid.set(this.perChild(result));
        this.family.set(result.family);
      },
    );
  }

  remove(): void {
    this.deleting.run(this.familiesService.remove(this.familyId), () => {
      this.toaster.success('Family account deleted.');
      void this.router.navigate(['/admin/families']);
    });
  }

  private perChild({ payments, family }: FamilyPaymentResult) {
    return family.children
      .map(({ id, name }) => ({
        name,
        amount: payments
          .filter(({ studentId }) => studentId === id)
          .reduce((sum, payment) => sum + payment.amount, 0),
      }))
      .filter(({ amount }) => amount > 0);
  }
}
