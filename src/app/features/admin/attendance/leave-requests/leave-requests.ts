import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, Subscription, debounceTime, distinctUntilChanged, finalize, map } from 'rxjs';
import {
  LEAVE_REMARK_MAX_LENGTH,
  LEAVE_STATUS_LABELS,
  LEAVE_TYPE_LABELS,
  LeaveRequest,
  LeaveStatus,
  LeaveSummary,
} from '@app/core/models/leave-request.model';
import { Page } from '@app/core/models/page.model';
import { LeaveRequestsService } from '@app/core/services/leave-requests.service';
import { ToastService } from '@app/core/services/toast.service';
import { downloadCsv } from '@app/shared/utlis/csv-export.util';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import { formatLeaveDates, formatLeaveDays } from '@app/shared/utlis/staff-attendance.util';

const PAGE_SIZE = 8;

const FILTERS: { value: LeaveStatus | undefined; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: undefined, label: 'All' },
];

/** Teachers' leave requests; the teacher sees the decision and the remark. */
@Component({
  selector: 'app-leave-requests',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './leave-requests.html',
  styleUrl: '../admin-attendance.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LeaveRequestsComponent {
  private readonly leaveService = inject(LeaveRequestsService);
  private readonly toaster = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  /** Owned by the page, which also shows the pending count on the tab. */
  readonly summary = input.required<LeaveSummary | null>();
  readonly decided = output<void>();

  readonly filters = FILTERS;
  readonly statusLabels = LEAVE_STATUS_LABELS;
  readonly typeLabels = LEAVE_TYPE_LABELS;
  readonly remarkMaxLength = LEAVE_REMARK_MAX_LENGTH;
  readonly formatLeaveDates = formatLeaveDates;
  readonly formatLeaveDays = formatLeaveDays;

  readonly status = signal<LeaveStatus | undefined>('pending');
  /** Null until the first page has loaded. */
  readonly requests = signal<Page<LeaveRequest> | null>(null);
  readonly selected = signal<LeaveRequest | null>(null);
  readonly remark = signal('');
  readonly isLoading = signal(false);
  readonly isDeciding = signal(false);
  readonly isExporting = signal(false);
  readonly errorMessage = signal('');

  readonly rangeLabel = computed(() => {
    const page = this.requests();
    if (!page?.total) return '';
    const first = (page.page - 1) * page.limit + 1;
    return `Showing ${first} to ${first + page.items.length - 1} of ${page.total}`;
  });

  private readonly searchChanges = new Subject<string>();
  private search = '';
  private request?: Subscription;

  constructor() {
    this.searchChanges
      .pipe(
        debounceTime(300),
        map((value) => value.trim()),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((search) => {
        this.search = search;
        this.openPage(1);
      });
    this.loadPage(1);
  }

  onSearch(value: string): void {
    this.searchChanges.next(value);
  }

  setStatus(status: LeaveStatus | undefined): void {
    this.status.set(status);
    this.openPage(1);
  }

  openPage(page: number): void {
    this.select(null);
    this.loadPage(page);
  }

  select(request: LeaveRequest | null): void {
    if (request?.id === this.selected()?.id) return;
    this.selected.set(request);
    this.remark.set('');
  }

  loadPage(page: number): void {
    this.request?.unsubscribe();
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.request = this.leaveService
      .getAll({ status: this.status(), search: this.search, page, limit: PAGE_SIZE })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: ({ data }) => {
          // Deciding the last request of the last page leaves that page empty.
          if (!data.items.length && page > 1) {
            this.loadPage(Math.max(1, Math.min(page - 1, data.totalPages)));
            return;
          }
          this.requests.set(data);
          if (!this.selected()) this.select(data.items[0] ?? null);
        },
        error: (error: unknown) =>
          this.errorMessage.set(getHttpErrorMessage(error, 'Unable to load the leave requests.')),
      });
  }

  decide(request: LeaveRequest, decision: 'approve' | 'reject'): void {
    if (this.isDeciding()) return;
    const remark = this.remark().trim();
    if (decision === 'reject' && !remark) {
      this.toaster.error('Add a reason before rejecting this leave request.');
      return;
    }

    this.isDeciding.set(true);
    this.leaveService[decision](request.id, remark)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isDeciding.set(false)),
      )
      .subscribe({
        next: ({ data }) => {
          this.toaster.success(
            `${data.teacherName}'s leave ${data.status}. They can see it in their portal.`,
          );
          this.selected.set(data);
          this.refresh();
        },
        // The error interceptor shows the message; the request may have been decided meanwhile.
        error: () => this.refresh(),
      });
  }

  /** Every request that matches the current filters. */
  exportRequests(): void {
    if (this.isExporting()) return;
    this.isExporting.set(true);

    this.leaveService
      .getEvery({ status: this.status(), search: this.search })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isExporting.set(false)),
      )
      .subscribe({
        next: (requests) => {
          if (!requests.length) {
            this.toaster.info('There are no leave requests to export.');
            return;
          }
          downloadCsv<LeaveRequest>(
            'leave-requests.csv',
            [
              { header: 'Teacher', value: ({ teacherName }) => teacherName },
              { header: 'Type', value: ({ type }) => LEAVE_TYPE_LABELS[type] },
              { header: 'From', value: ({ fromDate }) => fromDate },
              { header: 'To', value: ({ toDate }) => toDate },
              { header: 'Days', value: ({ days }) => days },
              { header: 'Status', value: ({ status }) => LEAVE_STATUS_LABELS[status] },
              { header: 'Reason', value: ({ reason }) => reason },
              { header: 'Admin remark', value: ({ adminRemark }) => adminRemark ?? '' },
            ],
            requests,
          );
          this.toaster.success('Leave report downloaded.');
        },
        error: () => undefined,
      });
  }

  private refresh(): void {
    this.decided.emit();
    this.loadPage(this.requests()?.page ?? 1);
  }
}
