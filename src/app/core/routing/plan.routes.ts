import { inject } from '@angular/core';
import { ResolveFn, Route, Routes } from '@angular/router';
import { PlanGuard } from '../guards/plan.guard';
import { PlanFeature, SchoolPlan } from '../models/plan.model';
import { PlanService } from '../services/plan.service';

/** Loads the plan before a portal opens, so its menu and pages do not change afterwards. */
export const planResolver: ResolveFn<SchoolPlan | null> = () => inject(PlanService).ensureLoaded();

/** Pages of a feature; without it in the plan they lead to the page about upgrading. */
export const planRoutes = (feature: PlanFeature, children: Routes): Route => ({
  path: '',
  canActivate: [PlanGuard],
  data: { feature },
  children,
});

/** Where PlanGuard leads to; every portal with `planRoutes` needs it. */
export const planLockedRoute: Route = {
  path: 'plan/:feature',
  loadComponent: () =>
    import('@shared/components/plan-locked/plan-locked-page').then((m) => m.PlanLockedPageComponent),
};
