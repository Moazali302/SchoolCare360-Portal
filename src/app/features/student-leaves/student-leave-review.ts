import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged, finalize, map } from 'rxjs';
import {
  LEAVE_REMARK_MAX_LENGTH,
  LEAVE_STATUS_LABELS,
  LeaveStatus,
} from '@app/core/models/leave-request.model';
import { StudentLeave } from '@app/core/models/student-leave.model';
import { StudentLeavesService } from '@app/core/services/student-leaves.service';
import { ToastService } from '@app/core/services/toast.service';
import { BadgeComponent } from '@app/shared/components/badge/badge';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { PaginationComponent } from '@app/shared/components/pagination/pagination';
import {
  SegmentOption,
  SegmentedControlComponent,
} from '@app/shared/components/segmented-control/segmented-control';
import { classTitle } from '@app/shared/utlis/class-title.util';
import { loadable } from '@app/shared/utlis/loadable.util';
import { formatLeaveDates, formatLeaveDays } from '@app/shared/utlis/staff-attendance.util';
import { LEAVE_STATUS_TONES } from '@app/shared/utlis/status-tone.util';

type Filter = LeaveStatus | 'all';

const PAGE_SIZE = 10;

/**
 * Leave requests of students, to approve or reject.
 * The backend sends a teacher only the students of their classes.
 */
@Component({
  selector: 'app-student-leave-review',
  imports: [
    DatePipe,
    BadgeComponent,
    LoadStateComponent,
    PaginationComponent,
    SegmentedControlComponent,
  ],
  templateUrl: './student-leave-review.html',
  styleUrl: './student-leave-review.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudentLeaveReviewComponent {
  private readonly leaves = inject(StudentLeavesService);
  private readonly toaster = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly filter = signal<Filter>('pending');
  readonly searchText = signal('');
  readonly page = signal(1);
  private readonly search = toSignal(
    toObservable(this.searchText).pipe(
      debounceTime(300),
      map((text) => text.trim()),
      distinctUntilChanged(),
    ),
    { initialValue: '' },
  );
  readonly requests = loadable(() => {
    const filter = this.filter();
    return this.leaves.getAll({
      page: this.page(),
      limit: PAGE_SIZE,
      search: this.search(),
      status: filter === 'all' ? undefined : filter,
    });
  }, 'Unable to load the leave requests.');
  /** The request that is being saved. */
  readonly savingId = signal<number | null>(null);

  protected readonly filters: SegmentOption<Filter>[] = [
    { value: 'pending', label: 'Pending' },
    { value: 'approved', label: 'Approved' },
    { value: 'rejected', label: 'Rejected' },
    { value: 'all', label: 'All' },
  ];
  protected readonly remarkMaxLength = LEAVE_REMARK_MAX_LENGTH;
  protected readonly statusLabels = LEAVE_STATUS_LABELS;
  protected readonly statusTones = LEAVE_STATUS_TONES;
  protected readonly classTitle = classTitle;
  protected readonly formatLeaveDates = formatLeaveDates;
  protected readonly formatLeaveDays = formatLeaveDays;

  setFilter(filter: Filter): void {
    this.filter.set(filter);
    this.page.set(1);
  }

  onSearch(text: string): void {
    this.searchText.set(text);
    this.page.set(1);
  }

  decide(request: StudentLeave, decision: 'approve' | 'reject', text: string): void {
    if (this.savingId()) return;
    const remark = text.trim();
    if (decision === 'reject' && !remark) {
      this.toaster.error('Write a reply before you reject this leave.');
      return;
    }

    this.savingId.set(request.id);
    this.leaves[decision](request.id, remark)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.savingId.set(null);
          this.refresh();
        }),
      )
      .subscribe({
        next: ({ studentName, status }) =>
          this.toaster.success(
            `${studentName}'s leave ${status}. They can see it in their portal.`,
          ),
        // The error interceptor shows the message; someone else may have decided meanwhile.
        error: () => undefined,
      });
  }

  /** Deciding the only request of a page leaves that page empty. */
  private refresh(): void {
    if (this.page() > 1 && this.requests.data()?.items.length === 1) {
      this.page.update((page) => page - 1);
    } else {
      this.requests.load();
    }
  }
}
