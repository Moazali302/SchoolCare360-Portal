import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import {
  LEAVE_MAX_BACKDATE_DAYS,
  LEAVE_REASON_MAX_LENGTH,
  LEAVE_STATUS_LABELS,
  LEAVE_TYPE_LABELS,
  LeaveRequest,
  LeaveType,
} from '@app/core/models/leave-request.model';
import { Page } from '@app/core/models/page.model';
import { LeaveRequestsService } from '@app/core/services/leave-requests.service';
import { ToastService } from '@app/core/services/toast.service';
import { toDateKey } from '@app/shared/utlis/date.util';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import { formatLeaveDates, formatLeaveDays } from '@app/shared/utlis/staff-attendance.util';

const PAGE_SIZE = 10;
const DAY_MS = 24 * 60 * 60 * 1000;

const datesInOrder = (group: AbstractControl): ValidationErrors | null => {
  const { fromDate, toDate } = group.value;
  return fromDate && toDate && toDate < fromDate ? { dateOrder: true } : null;
};

/** The teacher asks for leave here and follows the admin's decision. */
@Component({
  selector: 'app-teacher-leaves',
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule],
  templateUrl: './teacher-leaves.component.html',
  styleUrl: './teacher-leaves.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeacherLeavesComponent {
  private readonly leaveService = inject(LeaveRequestsService);
  private readonly toaster = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly types = Object.entries(LEAVE_TYPE_LABELS) as [LeaveType, string][];
  readonly typeLabels = LEAVE_TYPE_LABELS;
  readonly statusLabels = LEAVE_STATUS_LABELS;
  readonly reasonMaxLength = LEAVE_REASON_MAX_LENGTH;
  readonly earliestDate = toDateKey(new Date(Date.now() - LEAVE_MAX_BACKDATE_DAYS * DAY_MS));
  readonly formatLeaveDates = formatLeaveDates;
  readonly formatLeaveDays = formatLeaveDays;

  readonly form = inject(FormBuilder).nonNullable.group(
    {
      type: ['sick' as LeaveType],
      fromDate: ['', Validators.required],
      toDate: ['', Validators.required],
      reason: ['', [Validators.required, Validators.pattern(/\S/)]],
    },
    { validators: datesInOrder },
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
