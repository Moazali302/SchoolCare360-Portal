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
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { Subscription, finalize } from 'rxjs';
import { EXAM_NOTE_MAX_LENGTH, ExamPaper, PaperTeacherOption } from '@app/core/models/exam.model';
import { ExamsService } from '@app/core/services/exams.service';
import { ToastService } from '@app/core/services/toast.service';
import { initials } from '@app/features/teacher/pages/attendance/teacher-attendance.utils';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import { classLabel } from '../../schedules/schedule.utils';

const MAX_SUGGESTIONS = 3;

/** Side panel that assigns (or changes) the teacher who checks one paper. */
@Component({
  selector: 'app-assign-teacher',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './assign-teacher.html',
  styleUrl: './assign-teacher.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AssignTeacherComponent {
  private readonly examsService = inject(ExamsService);
  private readonly toaster = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly paper = input.required<ExamPaper>();
  readonly assigned = output<void>();
  readonly closed = output<void>();

  readonly noteMaxLength = EXAM_NOTE_MAX_LENGTH;
  readonly initials = initials;
  readonly teachers = signal<PaperTeacherOption[]>([]);
  readonly teacherId = signal<number | null>(null);
  readonly dueDate = signal('');
  readonly instructions = signal('');
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly errorMessage = signal('');

  readonly title = computed(() => {
    const { className, section, subject } = this.paper();
    return `${classLabel(className, section)} · ${subject}`;
  });
  readonly suggested = computed(() =>
    this.teachers()
      .filter(({ teachesSubject }) => teachesSubject)
      .slice(0, MAX_SUGGESTIONS),
  );
  readonly others = computed(() => this.teachers().filter((teacher) => !this.suggested().includes(teacher)));
  readonly isOtherSelected = computed(() => this.others().some(({ id }) => id === this.teacherId()));
  readonly selectedName = computed(() => this.teachers().find(({ id }) => id === this.teacherId())?.name ?? '');
  readonly dueDateError = computed(() => {
    if (!this.dueDate()) return 'Select the result due date.';
    return this.dueDate() < this.paper().examDate ? 'Due date must be on or after the exam date.' : '';
  });
  readonly canSave = computed(() => !!this.selectedName() && !this.dueDateError() && !this.isSaving());

  private request?: Subscription;

  constructor() {
    toObservable(this.paper)
      .pipe(takeUntilDestroyed())
      .subscribe((paper) => {
        this.teacherId.set(paper.teacherId);
        this.dueDate.set(paper.resultDueDate);
        this.instructions.set(paper.instructions ?? '');
        this.loadTeachers();
      });
  }

  loadTeachers(): void {
    this.request?.unsubscribe();
    this.teachers.set([]);
    this.errorMessage.set('');
    this.isLoading.set(true);

    this.request = this.examsService
      .getPaperTeachers(this.paper().id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: ({ data }) => this.teachers.set(data),
        error: (error: unknown) => this.errorMessage.set(getHttpErrorMessage(error, 'Unable to load teachers.')),
      });
  }

  save(): void {
    const teacherId = this.teacherId();
    if (!this.canSave() || teacherId === null) return;
    const { id, examStatus } = this.paper();
    const teacherName = this.selectedName();

    this.isSaving.set(true);
    this.errorMessage.set('');
    this.examsService
      .assignTeacher(id, {
        teacherId,
        resultDueDate: this.dueDate(),
        ...(this.instructions().trim() ? { instructions: this.instructions().trim() } : {}),
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: () => {
          this.toaster.success(
            examStatus === 'published'
              ? `${this.title()} assigned to ${teacherName}. An email is on its way.`
              : `${this.title()} assigned to ${teacherName}.`,
          );
          this.assigned.emit();
        },
        error: (error: unknown) =>
          this.errorMessage.set(getHttpErrorMessage(error, 'Unable to assign the teacher. Please try again.')),
      });
  }
}
