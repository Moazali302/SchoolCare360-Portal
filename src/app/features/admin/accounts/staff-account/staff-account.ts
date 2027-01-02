import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Advance, PaymentMethod, allowancesOf } from '@app/core/models/account.model';
import { FEE_PAYMENT_METHOD_LABELS } from '@app/core/models/fee.model';
import { StaffService } from '@app/core/services/staff.service';
import { ToastService } from '@app/core/services/toast.service';
import { BadgeComponent } from '@app/shared/components/badge/badge';
import { ConfirmDialogComponent } from '@app/shared/components/confirm-dialog/confirm-dialog';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { createAction } from '@app/shared/utlis/action.util';
import { toDateKey } from '@app/shared/utlis/date.util';
import { loadable } from '@app/shared/utlis/loadable.util';
import { formatPkr, isMoneyAmount } from '@app/shared/utlis/money.util';
import { StaffMonthComponent } from '../staff-month/staff-month';

/** What one person was paid, and the advances still to be taken back. */
@Component({
  selector: 'app-staff-account',
  imports: [
    DatePipe,
    FormsModule,
    RouterLink,
    BadgeComponent,
    ConfirmDialogComponent,
    LoadStateComponent,
    StaffMonthComponent,
  ],
  templateUrl: './staff-account.html',
  styleUrl: './staff-account.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StaffAccountComponent {
  private readonly staffService = inject(StaffService);
  private readonly toaster = inject(ToastService);

  readonly staffId = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
  readonly account = loadable(
    () => this.staffService.getAccount(this.staffId),
    'Unable to load this staff member.',
  );
  readonly methodLabels = FEE_PAYMENT_METHOD_LABELS;
  readonly methods = Object.entries(FEE_PAYMENT_METHOD_LABELS);
  readonly today = toDateKey(new Date());

  readonly amount = signal<number | null>(null);
  readonly instalment = signal<number | null>(null);
  readonly givenOn = signal(this.today);
  readonly method = signal<PaymentMethod>('cash');
  readonly note = signal('');
  readonly giving = createAction();
  readonly problem = computed(() => {
    const amount = this.amount();
    const instalment = this.instalment();
    if (!isMoneyAmount(amount)) return 'Enter the amount of the advance.';
    if (!isMoneyAmount(instalment) || instalment > amount) {
      return 'Enter how much is taken back each month, up to the whole advance.';
    }
    if (!this.givenOn() || this.givenOn() > this.today) return 'Choose the day, up to today.';
    return '';
  });

  readonly cancelling = signal<Advance | null>(null);
  readonly cancelAction = createAction();

  protected readonly formatPkr = formatPkr;
  protected readonly allowancesOf = allowancesOf;

  give(): void {
    const amount = this.amount();
    const monthlyInstalment = this.instalment();
    if (this.problem() || amount === null || monthlyInstalment === null) return;
    this.giving.run(
      this.staffService.giveAdvance(this.staffId, {
        amount,
        monthlyInstalment,
        givenOn: this.givenOn(),
        method: this.method(),
        note: this.note().trim() || undefined,
      }),
      (account) => {
        this.account.set(account);
        this.amount.set(null);
        this.instalment.set(null);
        this.note.set('');
        this.toaster.success('Advance recorded.');
      },
    );
  }

  cancel({ id }: Advance): void {
    this.cancelAction.run(this.staffService.cancelAdvance(id), (account) => {
      this.account.set(account);
      this.cancelling.set(null);
    });
  }
}
