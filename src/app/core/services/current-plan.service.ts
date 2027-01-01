import { Injectable, signal } from '@angular/core';
import { PlanFeature, PlanFeatureState, SchoolPlan } from '../models/plan.model';

/** Plan of the logged-in user's school. The backend enforces it; this only shapes the screens. */
@Injectable({ providedIn: 'root' })
export class CurrentPlanService {
  /** Null until loaded, and for users without a school. */
  readonly plan = signal<SchoolPlan | null>(null);

  feature(key: PlanFeature): PlanFeatureState | undefined {
    return this.plan()?.features.find((feature) => feature.key === key);
  }

  /** Without a plan nothing is locked: the backend still refuses what is not allowed. */
  isOpen(key: PlanFeature): boolean {
    return this.feature(key)?.isOpen ?? true;
  }
}
