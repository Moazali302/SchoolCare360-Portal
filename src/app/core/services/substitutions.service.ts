import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { toHttpParams } from '@app/shared/utlis/paging.util';
import { API } from '../constants/api.constants';
import {
  FreeTeacher,
  MySubstitution,
  SubstitutionDay,
  SubstitutionPeriodKey,
} from '../models/substitution.model';
import { ApiService } from './api.service';

const PATHS = API.SUBSTITUTIONS;

/** Who takes the classes of absent teachers. */
@Injectable({ providedIn: 'root' })
export class SubstitutionsService {
  private readonly api = inject(ApiService);

  getDay(date: string): Observable<SubstitutionDay> {
    return this.api
      .get<SubstitutionDay>(PATHS.DAY, toHttpParams({ date }))
      .pipe(map(({ data }) => data));
  }

  getFreeTeachers(period: SubstitutionPeriodKey): Observable<FreeTeacher[]> {
    return this.api
      .get<FreeTeacher[]>(PATHS.FREE_TEACHERS, toHttpParams(period))
      .pipe(map(({ data }) => data));
  }

  assign(period: SubstitutionPeriodKey, teacherId: number): Observable<SubstitutionDay> {
    return this.api
      .post<SubstitutionDay>(PATHS.ASSIGN, { ...period, teacherId })
      .pipe(map(({ data }) => data));
  }

  /** For one absent teacher, or for all on leave. */
  autoAssign(date: string, teacherId?: number): Observable<SubstitutionDay & { assigned: number }> {
    return this.api
      .post<SubstitutionDay & { assigned: number }>(PATHS.AUTO_ASSIGN, { date, teacherId })
      .pipe(map(({ data }) => data));
  }

  remove(id: number): Observable<SubstitutionDay> {
    return this.api.delete<SubstitutionDay>(PATHS.REMOVE(id)).pipe(map(({ data }) => data));
  }

  /** Teacher only. */
  getMine(): Observable<MySubstitution[]> {
    return this.api.get<MySubstitution[]>(PATHS.MINE).pipe(map(({ data }) => data));
  }
}
