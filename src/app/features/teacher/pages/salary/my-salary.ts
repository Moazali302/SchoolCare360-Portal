import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PayrollService } from '@app/core/services/payroll.service';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { loadable } from '@app/shared/utlis/loadable.util';
import { formatPkr } from '@app/shared/utlis/money.util';

/** The salaries the teacher was paid, each with its slip. */
@Component({
  selector: 'app-my-salary',
  imports: [DatePipe, RouterLink, LoadStateComponent],
  templateUrl: './my-salary.html',
  styleUrl: './my-salary.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MySalaryComponent {
  private readonly payrollService = inject(PayrollService);

  readonly slips = loadable(() => this.payrollService.getMine(), 'Unable to load your salaries.');
  readonly latest = computed(() => this.slips.data()?.[0] ?? null);

  protected readonly formatPkr = formatPkr;
}
