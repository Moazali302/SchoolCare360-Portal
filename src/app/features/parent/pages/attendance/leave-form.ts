import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { LEAVE_REASON_MAX_LENGTH } from '@app/core/models/leave-request.model';
import { StudentLeavesService } from '@app/core/services/student-leaves.service';
import { earliestLeaveDate, leaveDatesInOrder } from '@app/shared/utlis/leave-form.util';

/** The student asks their class teacher for leave. */
@Component({
  selector: 'app-leave-form',
  imports: [ReactiveFormsModule],
  templateUrl: './leave-form.html',
  styleUrl: './leave-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LeaveFormComponent {
  private readonly leaves = inject(StudentLeavesService);
  private readonly destroyRef = inject(DestroyRef);

  readonly sent = output<void>();

  readonly form = inject(FormBuilder).nonNullable.group(
    {
      fromDate: ['', Validators.required],
      toDate: ['', Validators.required],
      reason: ['', [Validators.required, Validators.pattern(/\S/)]],
    },
    { validators: leaveDatesInOrder },
  );
  readonly isSaving = signal(false);
  /** The last request went out; the form is back after "New request". */
  readonly isSent = signal(false);

  protected readonly earliestDate = earliestLeaveDate();
  protected readonly reasonMaxLength = LEAVE_REASON_MAX_LENGTH;

  /** Most leaves are a single day. */
  onFromDateChange(): void {
    const { fromDate, toDate } = this.form.getRawValue();
    if (!toDate || toDate < fromDate) this.form.patchValue({ toDate: fromDate });
  }

  hasDateError(): boolean {
    const { fromDate, toDate } = this.form.controls;
    return (fromDate.touched && fromDate.invalid) || (toDate.touched && toDate.invalid);
  }

  submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.isSaving()) return;
    this.isSaving.set(true);
    const { reason, ...dates } = this.form.getRawValue();

    this.leaves
      .create({ ...dates, reason: reason.trim() })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: () => {
          this.form.reset();
          this.isSent.set(true);
          this.sent.emit();
        },
        // The error interceptor already shows the message.
        error: () => undefined,
      });
  }
}
