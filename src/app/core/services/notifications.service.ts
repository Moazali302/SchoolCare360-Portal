import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { toHttpParams } from '@app/shared/utlis/paging.util';
import { API } from '../constants/api.constants';
import { silentRequest } from '../interceptors/silent-request';
import { NotificationList } from '../models/notification.model';
import { ApiService } from './api.service';

/**
 * The logged-in user's own; the backend takes the user from the login. All of
 * it runs in the background, without the global loader and error messages.
 */
@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private readonly api = inject(ApiService);

  /** `before` is the last one already shown, for the older ones. */
  getMine(before?: number): Observable<NotificationList> {
    return this.api
      .get<NotificationList>(API.NOTIFICATIONS.MINE, toHttpParams({ before }), silentRequest())
      .pipe(map(({ data }) => data));
  }

  getUnreadCount(): Observable<number> {
    return this.api
      .get<{ unread: number }>(API.NOTIFICATIONS.UNREAD_COUNT, undefined, silentRequest())
      .pipe(map(({ data }) => data.unread));
  }

  markRead(id: number): Observable<unknown> {
    return this.api.patch(API.NOTIFICATIONS.MARK_READ(id), {}, silentRequest());
  }

  markAllRead(): Observable<unknown> {
    return this.api.patch(API.NOTIFICATIONS.MARK_ALL_READ, {}, silentRequest());
  }
}
