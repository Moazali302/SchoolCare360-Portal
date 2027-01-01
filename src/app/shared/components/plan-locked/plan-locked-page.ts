import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
import { Role } from '@core/constants/roles.constants';
import { PlanFeature } from '@core/models/plan.model';
import { PlanLockedComponent } from './plan-locked';

/** Opened in place of a page that the school's plan does not include. */
@Component({
  selector: 'app-plan-locked-page',
  imports: [PlanLockedComponent],
  template: `<main [class.is-inset]="!isAdmin"><app-plan-locked [feature]="feature()" /></main>`,
  styles: `
    .is-inset {
      padding: 24px 32px;

      @media (max-width: 640px) {
        padding: 16px;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlanLockedPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly params = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });
  /** The admin layout has a margin of its own. */
  readonly isAdmin = inject(AuthService).getRole() === Role.ADMIN;
  readonly feature = computed(() => this.params().get('feature') as PlanFeature);
}
