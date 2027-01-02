import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PayrollService } from '@app/core/services/payroll.service';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { SalarySlipComponent } from '@app/shared/components/salary-slip/salary-slip';
import { loadable } from '@app/shared/utlis/loadable.util';
import { printPage } from '@app/shared/utlis/print.util';

/** One salary slip, ready to print. */
@Component({
  selector: 'app-slip-page',
  imports: [RouterLink, LoadStateComponent, SalarySlipComponent],
  template: `
    <main class="page">
      @if (slip.data(); as item) {
        <header class="head no-print">
          <div>
            <h1>{{ item.staff.name }}</h1>
            <p>{{ item.number }}</p>
          </div>
          <div class="actions">
            <a class="back" routerLink="/admin/payroll" [queryParams]="{ month: item.month }"
              ><span aria-hidden="true">‹</span> Payroll</a
            >
            <button
              type="button"
              class="btn btn--primary"
              (click)="print(item.number + ' ' + item.staff.name)"
            >
              Print or save PDF
            </button>
          </div>
        </header>
        <app-salary-slip [slip]="item" />
      } @else {
        <app-load-state [source]="slip" what="this salary slip" />
      }
    </main>
  `,
  styleUrl: './slip-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SlipPageComponent {
  private readonly payrollService = inject(PayrollService);
  private readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));

  readonly slip = loadable(
    () => this.payrollService.getSlip(this.id),
    'Unable to load this salary slip.',
  );

  protected readonly print = printPage;
}
