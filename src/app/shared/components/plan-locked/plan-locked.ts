import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
import { Role } from '@core/constants/roles.constants';
import { PlanFeature } from '@core/models/plan.model';
import { CurrentPlanService } from '@core/services/current-plan.service';

/** Stands in for a feature that the school's plan does not include. */
@Component({
  selector: 'app-plan-locked',
  imports: [RouterLink],
  template: `
    <span class="lock th-icon" style="--icon-url: url(/svg/lock.svg)" aria-hidden="true"></span>
    <h2>{{ state()?.label ?? 'This page' }}</h2>
    @if (isAdmin) {
      <p>
        This is part of the {{ neededPlan() }} plan. Your school is on the
        {{ currentPlan.plan()?.plan }} plan.
      </p>
      <a
        class="upgrade"
        routerLink="/admin/complaints/raise"
        [queryParams]="{ subject: 'Upgrade to the ' + neededPlan() + ' plan' }"
        >Upgrade</a
      >
    } @else {
      <p>This is not part of your school's plan. Please contact your school office.</p>
    }
  `,
  styleUrl: './plan-locked.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlanLockedComponent {
  readonly currentPlan = inject(CurrentPlanService);
  /** Only the admin can upgrade. */
  readonly isAdmin = inject(AuthService).getRole() === Role.ADMIN;

  readonly feature = input.required<PlanFeature>();
  readonly state = computed(() => this.currentPlan.feature(this.feature()));
  readonly neededPlan = computed(() => this.state()?.plan ?? 'next');
}
