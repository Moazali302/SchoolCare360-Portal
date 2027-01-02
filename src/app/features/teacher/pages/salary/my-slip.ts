import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PayrollService } from '@app/core/services/payroll.service';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { SalarySlipComponent } from '@app/shared/components/salary-slip/salary-slip';
import { loadable } from '@app/shared/utlis/loadable.util';
import { printPage } from '@app/shared/utlis/print.util';

/** One of the teacher's own slips. The email and the bell lead here. */
@Component({
  selector: 'app-my-slip',
  imports: [RouterLink, LoadStateComponent, SalarySlipComponent],
  template: `
    <main class="page">
      <header class="head no-print">
        <h1>Salary slip</h1>
        <div class="actions">
          <a class="back" routerLink="/teacher/salary"
            ><span aria-hidden="true">‹</span> All salaries</a
          >
          @if (slip(); as item) {
            <button type="button" class="btn btn--primary" (click)="print(item.number)">
              Print or save PDF
            </button>
          }
        </div>
      </header>
      @if (slip(); as item) {
        <app-salary-slip [slip]="item" />
      } @else if (slips.data()) {
        <section class="card">
          <p class="text">This slip is no longer available. The school may have corrected it.</p>
        </section>
      } @else {
        <app-load-state [source]="slips" what="your salary slip" />
      }
    </main>
  `,
  styleUrl: './my-slip.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MySlipComponent {
  private readonly payrollService = inject(PayrollService);
  private readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));

  readonly slips = loadable(
    () => this.payrollService.getMine(),
    'Unable to load your salary slip.',
  );
  readonly slip = computed(() => this.slips.data()?.find(({ id }) => id === this.id) ?? null);

  protected readonly print = printPage;
}
