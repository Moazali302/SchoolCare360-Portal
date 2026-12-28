import { DatePipe, formatDate } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FEE_CHARGE_KIND_LABELS } from '@app/core/models/fee.model';
import { StudentBillDetail, billBalance } from '@app/core/models/student-portal.model';
import { StudentPortalService } from '@app/core/services/student-portal.service';
import { FeeStatusComponent } from '@app/shared/components/fee-status/fee-status';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { toDateKey } from '@app/shared/utlis/date.util';
import { loadable } from '@app/shared/utlis/loadable.util';
import { formatAmount, formatPkr } from '@app/shared/utlis/money.util';
import { monthName } from '@app/shared/utlis/month.util';
import { StatTileComponent } from '../../components/stat-tile/stat-tile';
import { chargeLines, dueDateNote, dueLines, feeBanner } from './fees.util';

/** The newest bill with its lines, and the vouchers before it. */
@Component({
  selector: 'app-student-fees',
  imports: [DatePipe, RouterLink, FeeStatusComponent, LoadStateComponent, StatTileComponent],
  templateUrl: './student-fees.html',
  styleUrl: './student-fees.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudentFeesComponent {
  private readonly portal = inject(StudentPortalService);

  readonly fees = loadable(() => this.portal.getFees(), 'Unable to load your fees.');
  readonly banner = computed(() => {
    const bill = this.fees.data()?.current;
    return bill ? feeBanner(bill) : null;
  });

  protected readonly today = toDateKey(new Date());
  protected readonly kindLabels = FEE_CHARGE_KIND_LABELS;
  protected readonly billBalance = billBalance;
  protected readonly chargeLines = chargeLines;
  protected readonly dueDateNote = dueDateNote;
  protected readonly dueLines = dueLines;
  protected readonly formatAmount = formatAmount;
  protected readonly formatPkr = formatPkr;
  protected readonly monthName = monthName;

  paidNote({ payments }: StudentBillDetail): string {
    return payments.length
      ? `Received ${formatDate(payments[0].receivedAt, 'MMMM d', 'en-US')}`
      : 'No payment yet';
  }
}
