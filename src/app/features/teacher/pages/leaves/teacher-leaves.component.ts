import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import {
  LEAVE_REASON_MAX_LENGTH,
  LEAVE_STATUS_LABELS,
  LEAVE_TYPE_LABELS,
  LeaveRequest,
  LeaveType,
} from '@app/core/models/leave-request.model';
import { Page } from '@app/core/models/page.model';
import { LeaveRequestsService } from '@app/core/services/leave-requests.service';
import { ToastService } from '@app/core/services/toast.service';
import { StudentLeaveReviewComponent } from '@app/features/student-leaves/student-leave-review';
import {
  SegmentOption,
  SegmentedControlComponent,
} from '@app/shared/components/segmented-control/segmented-control';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import { earliestLeaveDate, leaveDatesInOrder } from '@app/shared/utlis/leave-form.util';
import { formatLeaveDates, formatLeaveDays } from '@app/shared/utlis/staff-attendance.util';

const PAGE_SIZE = 10;
const DAY_MS = 24 * 60 * 60 * 1000;

type LeaveView = 'mine' | 'students';

/** The teacher's own leaves, and the leave requests of the students they teach. */
@Component({
  selector: 'app-teacher-leaves',
  standalone: true,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    SegmentedControlComponent,
    StudentLeaveReviewComponent,
  ],
  templateUrl: './teacher-leaves.component.html',
  styleUrl: './teacher-leaves.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeacherLeavesComponent {
  private readonly leaveService = inject(LeaveRequestsService);
  private readonly toaster = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly views: SegmentOption<LeaveView>[] = [
    { value: 'mine', label: 'My leaves' },
    { value: 'students', label: 'Student requests' },
  ];
  /** A notification about a student's request links here with `?view=students`. */
  readonly view = signal<LeaveView>(
    inject(ActivatedRoute).snapshot.queryParamMap.get('view') === 'students' ? 'students' : 'mine',
  );

  readonly types = Object.entries(LEAVE_TYPE_LABELS) as [LeaveType, string][];
  readonly typeLabels = LEAVE_TYPE_LABELS;
  readonly statusLabels = LEAVE_STATUS_LABELS;
  readonly reasonMaxLength = LEAVE_REASON_MAX_LENGTH;
  readonly earliestDate = earliestLeaveDate();
  readonly formatLeaveDates = formatLeaveDates;
  readonly formatLeaveDays = formatLeaveDays;

  readonly form = inject(FormBuilder).nonNullable.group(
    {
      type: ['sick' as LeaveType],
      fromDate: ['', Validators.required],
      toDate: ['', Validators.required],
      reason: ['', [Validators.required, Validators.pattern(/\S/)]],
    },
    { validators: leaveDatesInOrder },
  );
  private readonly value = toSignal(this.form.valueChanges, { initialValue: this.form.value });
  readonly days = computed(() => {
    const { fromDate, toDate } = this.value();
    if (!fromDate || !toDate || toDate < fromDate) return 0;
    return Math.round((Date.parse(toDate) - Date.parse(fromDate)) / DAY_MS) + 1;
  });

  /** Null until the first page has loaded. */
  readonly requests = signal<Page<LeaveRequest> | null>(null);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly loadError = signal('');

  constructor() {
    this.loadPage(1);
  }

  loadPage(page: number): void {
    this.isLoading.set(true);
    this.loadError.set('');
    this.leaveService
      .getMine({ page, limit: PAGE_SIZE })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: ({ data }) => this.requests.set(data),
        error: (error: unknown) =>
          this.loadError.set(getHttpErrorMessage(error, 'Unable to load your leave requests.')),
      });
  }

  /** Most leaves are a single day. */
  onFromDateChange(): void {
    const { fromDate, toDate } = this.form.getRawValue();
    if (!toDate || toDate < fromDate) this.form.patchValue({ toDate: fromDate });
  }

  submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.isSaving()) return;
    this.isSaving.set(true);
    const value = this.form.getRawValue();

    this.leaveService
      .create({ ...value, reason: value.reason.trim() })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: () => {
          this.toaster.success('Leave request sent to your admin.');
          this.form.reset();
          this.loadPage(1);
        },
        // The error interceptor already shows the message.
        error: () => undefined,
      });
  }
}
