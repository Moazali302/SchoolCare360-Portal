import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { EMPTY, Subscription, catchError, exhaustMap, filter, fromEvent, merge, timer } from 'rxjs';
import { AppNotification } from '@app/core/models/notification.model';
import { NotificationsService } from '@app/core/services/notifications.service';
import { RELOAD_PAGE } from '@app/core/routing/page-reuse.strategy';
import { TimeAgoPipe } from '@app/pipe/time-ago.pipe';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import { notificationLink } from './notification-link.util';

const REFRESH_MS = 60_000;
const MAX_SHOWN_COUNT = 99;

/** The bell of the header: how many are unread, and the list with links to their screens. */
@Component({
  selector: 'app-notification-bell',
  imports: [TimeAgoPipe],
  templateUrl: './notification-bell.html',
  styleUrl: './notification-bell.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'onEscape()',
  },
})
export class NotificationBellComponent {
  private readonly notifications = inject(NotificationsService);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');

  readonly role = input.required<string>();

  readonly isOpen = signal(false);
  readonly unread = signal(0);
  readonly items = signal<AppNotification[]>([]);
  readonly hasMore = signal(false);
  readonly isLoading = signal(false);
  readonly error = signal('');
  readonly badge = computed(() =>
    this.unread() > MAX_SHOWN_COUNT ? `${MAX_SHOWN_COUNT}+` : `${this.unread()}`,
  );
  readonly label = computed(() =>
    this.unread() ? `Notifications, ${this.unread()} unread` : 'Notifications',
  );
  private listRequest?: Subscription;

  constructor() {
    // At once, every minute, and when the user comes back to the tab.
    merge(timer(0, REFRESH_MS), fromEvent(this.document, 'visibilitychange'))
      .pipe(
        filter(() => !this.document.hidden),
        exhaustMap(() => this.notifications.getUnreadCount().pipe(catchError(() => EMPTY))),
        takeUntilDestroyed(),
      )
      .subscribe((unread) => this.unread.set(unread));
  }

  toggle(): void {
    this.isOpen.update((isOpen) => !isOpen);
    if (this.isOpen()) this.load();
  }

  /** The newest ones, or those after the last one shown. */
  load(before?: number): void {
    this.listRequest?.unsubscribe();
    this.isLoading.set(true);
    this.error.set('');
    this.listRequest = this.notifications
      .getMine(before)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ items, hasMore, unread }) => {
          this.items.update((shown) => (before ? [...shown, ...items] : items));
          this.hasMore.set(hasMore);
          this.unread.set(unread);
          this.isLoading.set(false);
        },
        error: (error: unknown) => {
          this.error.set(getHttpErrorMessage(error, 'Unable to load your notifications.'));
          this.isLoading.set(false);
        },
      });
  }

  loadOlder(): void {
    this.load(this.items().at(-1)?.id);
  }

  open(notification: AppNotification): void {
    if (!notification.isRead) {
      this.setRead(({ id }) => id === notification.id);
      this.unread.update((unread) => Math.max(0, unread - 1));
      // Not tied to the header, so that leaving the page does not cancel it.
      this.notifications.markRead(notification.id).subscribe({ error: () => undefined });
    }
    this.isOpen.set(false);
    const link = notificationLink(notification, this.role());
    if (link) {
      // The same page may already be open, without what the notification is about.
      void this.router.navigateByUrl(link, { onSameUrlNavigation: 'reload', info: RELOAD_PAGE });
    }
  }

  markAllRead(): void {
    this.notifications
      .markAllRead()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.setRead(() => true);
          this.unread.set(0);
        },
        error: (error: unknown) => this.error.set(getHttpErrorMessage(error)),
      });
  }

  onDocumentClick({ target }: Event): void {
    // A clicked row can be gone by now, so only what is still on the page counts.
    if (target instanceof Node && target.isConnected && !this.host.nativeElement.contains(target)) {
      this.isOpen.set(false);
    }
  }

  onEscape(): void {
    if (!this.isOpen()) return;
    this.isOpen.set(false);
    this.trigger().nativeElement.focus();
  }

  private setRead(isAffected: (item: AppNotification) => boolean): void {
    this.items.update((items) =>
      items.map((item) => (isAffected(item) ? { ...item, isRead: true } : item)),
    );
  }
}
