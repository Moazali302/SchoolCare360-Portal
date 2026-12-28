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
import {
  COMPLAINT_TEXT_MAX_LENGTH,
  SCHOOL_COMPLAINT_CATEGORY_LABELS,
  SchoolComplaintCategory,
} from '@app/core/models/Complaint.model';
import { ComplaintsService } from '@app/core/services/complaint.service';

/** The student reports a problem to the school. */
@Component({
  selector: 'app-complaint-form',
  imports: [ReactiveFormsModule],
  templateUrl: './complaint-form.html',
  styleUrl: './complaint-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ComplaintFormComponent {
  private readonly complaints = inject(ComplaintsService);
  private readonly destroyRef = inject(DestroyRef);

  readonly sent = output<void>();

  readonly form = inject(FormBuilder).nonNullable.group({
    category: ['' as SchoolComplaintCategory | '', Validators.required],
    subject: ['', [Validators.required, Validators.pattern(/\S/)]],
    description: ['', [Validators.required, Validators.pattern(/\S/)]],
  });
  readonly isSaving = signal(false);
  /** The last complaint went out; the form is back after "New complaint". */
  readonly isSent = signal(false);

  protected readonly textMaxLength = COMPLAINT_TEXT_MAX_LENGTH;
  protected readonly categories = Object.entries(SCHOOL_COMPLAINT_CATEGORY_LABELS) as [
    SchoolComplaintCategory,
    string,
  ][];

  isInvalid(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.touched && control.invalid;
  }

  submit(): void {
    this.form.markAllAsTouched();
    const { category, ...text } = this.form.getRawValue();
    if (this.form.invalid || !category || this.isSaving()) return;
    this.isSaving.set(true);

    this.complaints
      .createMyComplaint({ ...text, category })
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
