import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { toHttpParams } from '@app/shared/utlis/paging.util';
import { API } from '../constants/api.constants';
import {
  Family,
  FamilyListItem,
  FamilyPaymentPayload,
  FamilyPaymentResult,
  FamilySuggestion,
  SaveFamilyPayload,
} from '../models/family.model';
import { Page, PageQuery } from '../models/page.model';
import { ApiService } from './api.service';

const PATHS = API.FAMILIES;

/** Families of the school. Admin only. */
@Injectable({ providedIn: 'root' })
export class FamiliesService {
  private readonly api = inject(ApiService);

  getAll(query: PageQuery & { search: string }): Observable<Page<FamilyListItem>> {
    return this.api
      .get<Page<FamilyListItem>>(PATHS.LIST, toHttpParams(query))
      .pipe(map(({ data }) => data));
  }

  getSuggestions(): Observable<FamilySuggestion[]> {
    return this.api.get<FamilySuggestion[]>(PATHS.SUGGESTIONS).pipe(map(({ data }) => data));
  }

  get(id: number): Observable<Family> {
    return this.api.get<Family>(PATHS.GET(id)).pipe(map(({ data }) => data));
  }

  create(payload: SaveFamilyPayload): Observable<Family> {
    return this.api.post<Family>(PATHS.CREATE, payload).pipe(map(({ data }) => data));
  }

  update(id: number, payload: SaveFamilyPayload): Observable<Family> {
    return this.api.put<Family>(PATHS.UPDATE(id), payload).pipe(map(({ data }) => data));
  }

  remove(id: number): Observable<unknown> {
    return this.api.delete<unknown>(PATHS.DELETE(id)).pipe(map(({ data }) => data));
  }

  /** One amount for all children: it pays the oldest open bills first. */
  pay(id: number, payload: FamilyPaymentPayload): Observable<FamilyPaymentResult> {
    return this.api
      .post<FamilyPaymentResult>(PATHS.PAYMENT(id), payload)
      .pipe(map(({ data }) => data));
  }
}
