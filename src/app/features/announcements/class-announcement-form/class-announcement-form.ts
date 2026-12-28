import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import {
  AnnouncementClass,
  AnnouncementOption,
  SchoolAnnouncementPriority,
} from '@app/core/models/school-announcement.model';
import { SchoolAnnouncementsService } from '@app/core/services/school-announcements.service';
import { ToastService } from '@app/core/services/toast.service';
import { fieldError, notBlank } from '@app/features/admin/settings/settings-form.util';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';

/** A teacher writes to the students of one of their classes. */
@Component({
  selector: 'app-class-announcement-form',
  imports: [ReactiveFormsModule],
  templateUrl: './class-announcement-form.html',
  styleUrl: './class-announcement-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClassAnnouncementFormComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly announcementsService = inject(SchoolAnnouncementsService);
  private readonly toaster = inject(ToastService);

  readonly sent = output<void>();
  readonly cancelled = output<void>();

  readonly priorities: AnnouncementOption<SchoolAnnouncementPriority>[] = [
    { value: 'NORMAL', label: 'Normal' },
    { value: 'IMPORTANT', label: 'Important' },
    { value: 'URGENT', label: 'Urgent' },
  ];
  readonly fieldError = fieldError;

  /** Null until loaded. */
  readonly classes = signal<AnnouncementClass[] | null>(null);
  readonly loadError = signal('');
  readonly isSending = signal(false);

  readonly form = inject(NonNullableFormBuilder).group({
    classId: ['', Validators.required],
    title: ['', [notBlank, Validators.maxLength(255)]],
    message: ['', [notBlank, Validators.maxLength(500)]],
    priority: ['NORMAL' as SchoolAnnouncementPriority],
  });

  constructor() {
    this.loadClasses();
  }

  loadClasses(): void {
    this.loadError.set('');
    this.announcementsService
      .getMyClasses()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
          this.classes.set(data);
          if (data.length === 1) this.form.controls.classId.setValue(data[0].id);
        },
        error: (error: unknown) => this.loadError.set(getHttpErrorMessage(error)),
      });
  }

  send(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.isSending()) return;

    this.isSending.set(true);
    this.announcementsService
      .createForClass(this.form.getRawValue())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSending.set(false)),
      )
      .subscribe({
        next: ({ data }) => {
          this.toaster.success(`Announcement sent to class ${data.classLabel}.`);
          this.sent.emit();
        },
        error: (error: unknown) => this.toaster.error(getHttpErrorMessage(error)),
      });
  }
}
