import { HttpParams } from '@angular/common/http';
import { EMPTY, Observable, expand, map, reduce } from 'rxjs';
import { ApiResponse } from '@app/core/models/api-response.model';
import { Page, PageQuery } from '@app/core/models/page.model';

const MAX_PAGE_SIZE = 100;

/** Drops empty filters: the API rejects blank values. */
export function toHttpParams(query: object): HttpParams {
  const entries = Object.entries(query).filter(([, value]) => value !== undefined && value !== '');
  return new HttpParams({ fromObject: Object.fromEntries(entries) });
}

/** Every matching row, page by page, for the exports. */
export function loadAllPages<T>(
  load: (page: PageQuery) => Observable<ApiResponse<Page<T>>>,
): Observable<T[]> {
  return load({ page: 1, limit: MAX_PAGE_SIZE }).pipe(
    expand(({ data }) =>
      data.page < data.totalPages ? load({ page: data.page + 1, limit: MAX_PAGE_SIZE }) : EMPTY,
    ),
    map(({ data }) => data.items),
    reduce((all, items) => all.concat(items), [] as T[]),
  );
}
