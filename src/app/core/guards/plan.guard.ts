import { Injectable, inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, Router, UrlTree } from '@angular/router';
import { Observable, map, switchMap, of } from 'rxjs';
import { PlanFeature } from '../models/plan.model';
import { CurrentPlanService } from '../services/current-plan.service';
import { PlanService } from '../services/plan.service';

/** Opens the pages of `data.feature` only when the school's plan includes it. */
@Injectable({ providedIn: 'root' })
export class PlanGuard implements CanActivate {
  private readonly planService = inject(PlanService);
  private readonly currentPlan = inject(CurrentPlanService);
  private readonly router = inject(Router);

  canActivate(route: ActivatedRouteSnapshot): Observable<boolean | UrlTree> {
    const feature: PlanFeature = route.data['feature'];
    const portal = route.pathFromRoot.find(({ url }) => url.length)?.url[0].path;

    return this.planService.ensureLoaded().pipe(
      // Asked again before refusing: the school may have upgraded since the login.
      switchMap((plan) => (this.currentPlan.isOpen(feature) ? of(plan) : this.planService.load())),
      map(
        () =>
          this.currentPlan.isOpen(feature) ||
          this.router.createUrlTree(['/', portal, 'plan', feature]),
      ),
    );
  }
}
