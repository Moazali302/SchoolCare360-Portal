import { Injectable, inject } from '@angular/core';
import { EMPTY, Observable, expand, map, reduce } from 'rxjs';
import { toHttpParams } from '@app/shared/utlis/paging.util';
import { API } from '../constants/api.constants';
import { FinanceSummary, Ledger, LedgerEntry, LedgerFilters } from '../models/account.model';
import { PageQuery } from '../models/page.model';
import { ApiService } from './api.service';

/** The most the API gives at once. */
const EXPORT_PAGE_SIZE = 2000;

/** Everything that came in and went out. Admin only. */
@Injectable({ providedIn: 'root' })
export class LedgerService {
  private readonly api = inject(ApiService);

  get(query: LedgerFilters & PageQuery): Observable<Ledger> {
    return this.api.get<Ledger>(API.LEDGER.GET, toHttpParams(query)).pipe(map(({ data }) => data));
  }

  /** Every entry that matches, for the download and the print. */
  getAll(filters: LedgerFilters): Observable<LedgerEntry[]> {
    const load = (page: number) => this.get({ ...filters, page, limit: EXPORT_PAGE_SIZE });
    return load(1).pipe(
      expand(({ page, totalPages }) => (page < totalPages ? load(page + 1) : EMPTY)),
      reduce((all, { items }) => all.concat(items), [] as LedgerEntry[]),
    );
  }

  getSummary(month: string): Observable<FinanceSummary> {
    return this.api
      .get<FinanceSummary>(API.LEDGER.SUMMARY, toHttpParams({ month }))
      .pipe(map(({ data }) => data));
  }
}
