import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { DatePipe, TitleCasePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, finalize } from 'rxjs';
import { ReceivedAnnouncement } from '@app/core/models/school-announcement.model';
import { SchoolAnnouncementsService } from '@app/core/services/school-announcements.service';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import { ClassAnnouncementFormComponent } from './class-announcement-form/class-announcement-form';

type AnnouncementFeed = 'received' | 'sent';

const PAGE_SIZE = 20;

/** Announcements of a teacher or student; teachers can also write to their classes. */
@Component({
  selector: 'app-recipient-announcements',
  imports: [DatePipe, TitleCasePipe, ClassAnnouncementFormComponent],
  templateUrl: './recipient-announcements.html',
  styleUrl: './recipient-announcements.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecipientAnnouncementsComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly announcementsService = inject(SchoolAnnouncementsService);

  readonly isTeacher = inject(ActivatedRoute).snapshot.data['viewer'] === 'teacher';
  readonly tabs: { feed: AnnouncementFeed; label: string }[] = [
    { feed: 'received', label: 'From school' },
    { feed: 'sent', label: 'Sent to my classes' },
  ];

  readonly feed = signal<AnnouncementFeed>('received');
  readonly announcements = signal<ReceivedAnnouncement[]>([]);
  readonly currentPage = signal(1);
  readonly totalPages = signal(1);
  readonly isLoading = signal(false);
  readonly error = signal('');
  readonly isFormOpen = signal(false);

  private request?: Subscription;

  constructor() {
    this.loadAnnouncements(1);
  }

  selectFeed(feed: AnnouncementFeed): void {
    if (feed === this.feed()) return;
    this.feed.set(feed);
    this.loadAnnouncements(1);
  }

  onSent(): void {
    this.isFormOpen.set(false);
    this.feed.set('sent');
    this.loadAnnouncements(1);
  }

  loadAnnouncements(page = this.currentPage()): void {
    // A slow answer for the previous tab must not replace the current one.
    this.request?.unsubscribe();
    this.isLoading.set(true);
    this.error.set('');
    this.request = this.announcementsService[
      this.feed() === 'sent' ? 'getSentToClasses' : 'getReceived'
    ](page, PAGE_SIZE)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: ({ data }) => {
          this.announcements.set(data.items);
          this.currentPage.set(data.page);
          this.totalPages.set(Math.max(1, data.totalPages));
        },
        error: (error: unknown) => this.error.set(getHttpErrorMessage(error)),
      });
  }
}
