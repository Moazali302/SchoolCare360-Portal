import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { StudentPortalService } from '@app/core/services/student-portal.service';
import { FeeStatusComponent } from '@app/shared/components/fee-status/fee-status';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { loadable } from '@app/shared/utlis/loadable.util';
import { formatAmount, formatPkr } from '@app/shared/utlis/money.util';
import { monthName } from '@app/shared/utlis/month.util';
import { printPage } from '@app/shared/utlis/print.util';
import { chargeLines, dueLines } from '../fees/fees.util';

/**
 * A fee voucher to print or save as a PDF: the newest one, or `?bill=<id>`.
 * With `?print=1` the print dialog opens by itself.
 */
@Component({
  selector: 'app-student-voucher',
  imports: [DatePipe, RouterLink, FeeStatusComponent, LoadStateComponent],
  templateUrl: './student-voucher.html',
  styleUrl: './student-voucher.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudentVoucherComponent {
  private readonly portal = inject(StudentPortalService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly injector = inject(Injector);

  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  private readonly billId = computed(() => this.params().get('bill') ?? undefined);

  readonly voucher = loadable(
    () => this.portal.getVoucher(this.billId()),
    'Unable to load your voucher.',
  );
  readonly lines = computed(() => {
    const bill = this.voucher.data()?.bill;
    return bill ? [...dueLines(bill), ...chargeLines(bill)] : [];
  });
  /** Without a bank account the fee is paid at the school office. */
  readonly copies = computed(() =>
    this.voucher.data()?.account ? ['Bank', 'School', 'Student'] : ['School', 'Student'],
  );

  protected readonly formatAmount = formatAmount;
  protected readonly formatPkr = formatPkr;
  protected readonly monthName = monthName;

  constructor() {
    effect(() => {
      if (!this.params().has('print') || this.voucher.isLoading() || !this.voucher.data()) return;
      // Taken out of the address, so that a refresh does not print again.
      void this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { print: null },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      });
      afterNextRender(() => this.print(), { injector: this.injector });
    });
  }

  print(): void {
    const bill = this.voucher.data()?.bill;
    if (bill) printPage(`Fee voucher ${bill.voucherNo}`);
  }
}
