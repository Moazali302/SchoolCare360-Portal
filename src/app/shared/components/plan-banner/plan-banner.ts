import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurrentPlanService } from '@core/services/current-plan.service';

/** Tells the admin that the plan has ended; nothing while it runs. */
@Component({
  selector: 'app-plan-banner',
  imports: [DatePipe, RouterLink],
  template: `
    @if (endedPlan(); as plan) {
      <aside role="status" [class.is-read-only]="plan.status === 'read_only'">
        <p>
          Your {{ plan.isTrial ? 'free trial' : plan.plan + ' plan' }} ended on {{ plan.endDate | date: 'd MMM y' }}.
          @if (plan.status === 'read_only') {
            You can open your records, but nothing can be added or changed until
            {{ plan.isTrial ? 'you choose a plan' : 'it is renewed' }}.
          } @else {
            From {{ plan.readOnlyFrom | date: 'd MMM y' }} nothing can be added or changed.
          }
        </p>
        <a
          routerLink="/admin/complaints/raise"
          [queryParams]="{
            subject: plan.isTrial
              ? 'Choose a plan after the free trial'
              : 'Renew our ' + plan.plan + ' plan',
          }"
          >{{ plan.isTrial ? 'Choose a plan' : 'Renew plan' }}</a
        >
      </aside>
    }
  `,
  styleUrl: './plan-banner.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlanBannerComponent {
  private readonly plan = inject(CurrentPlanService).plan;
  readonly endedPlan = computed(() => {
    const plan = this.plan();
    return plan && plan.status !== 'active' ? plan : null;
  });
}
