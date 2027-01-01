import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { API } from '../constants/api.constants';
import { silentRequest } from '../interceptors/silent-request';
import { SchoolPlan } from '../models/plan.model';
import { ApiService } from './api.service';
import { CurrentPlanService } from './current-plan.service';

@Injectable({ providedIn: 'root' })
export class PlanService {
  private readonly api = inject(ApiService);
  private readonly current = inject(CurrentPlanService);

  /** Asks the backend once per login. */
  ensureLoaded(): Observable<SchoolPlan | null> {
    const plan = this.current.plan();
    return plan ? of(plan) : this.load();
  }

  /** A failure leaves the plan as it was, so it never keeps anyone out of the portal. */
  load(): Observable<SchoolPlan | null> {
    return this.api.get<SchoolPlan>(API.PLAN, undefined, silentRequest()).pipe(
      map(({ data }) => data),
      tap((plan) => this.current.plan.set(plan)),
      catchError(() => of(this.current.plan())),
    );
  }
}
