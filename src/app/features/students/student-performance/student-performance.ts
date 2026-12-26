import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import {
  PERFORMANCE_STATUS_LABELS,
  STUDENT_REMARK_MAX_LENGTH,
  StudentPerformanceDetail,
  StudentResult,
} from '@app/core/models/student-performance.model';
import { StudentPerformanceService } from '@app/core/services/student-performance.service';
import { ToastService } from '@app/core/services/toast.service';
import { classLabel } from '@app/features/admin/schedules/schedule.utils';
import { formatRollNo } from '@app/features/teacher/pages/attendance/teacher-attendance.utils';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';

type Viewer = 'teacher' | 'admin' | 'student';

/**
 * One student's attendance, results and teacher remarks. Route data `viewer`
 * picks the side: teachers also edit their own remark, admins and the student
 * only read.
 */
@Component({
  selector: 'app-student-performance',
  standalone: true,
  imports: [DatePipe, RouterLink],
  templateUrl: './student-performance.html',
  styleUrl: './student-performance.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudentPerformanceComponent {
  private readonly performanceService = inject(StudentPerformanceService);
  private readonly toaster = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute).snapshot;

  private readonly studentId = this.route.paramMap.get('studentId') ?? '';
  readonly viewer = this.route.data['viewer'] as Viewer;

  readonly statusLabels = PERFORMANCE_STATUS_LABELS;
  readonly remarkMaxLength = STUDENT_REMARK_MAX_LENGTH;

  readonly student = signal<StudentPerformanceDetail | null>(null);
  readonly loadError = signal('');
  readonly saveError = signal('');
  readonly isEditing = signal(false);
  readonly isSaving = signal(false);
  readonly draft = signal('');

  readonly subtitle = computed(() => {
    const student = this.student();
    if (!student) return '';
    return [
      student.className ? `Class ${classLabel(student.className, student.section ?? '')}` : 'No class',
      `Roll no. ${formatRollNo(student.rollNo)}`,
      `Father: ${student.fatherName}`,
    ].join(' · ');
  });
  readonly myRemark = computed(() => this.student()?.remarks.find(({ isMine }) => isMine)?.remark ?? '');
  readonly canSave = computed(() => !this.isSaving() && this.draft().trim() !== this.myRemark());

  constructor() {
    this.load();
  }

  load(): void {
    this.loadError.set('');
    const request$ =
      this.viewer === 'student'
        ? this.performanceService.getOwn()
        : this.performanceService.getStudent(this.studentId);
    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ data }) => {
        this.student.set(data);
        if (this.viewer === 'teacher' && this.route.queryParamMap.get('edit') === 'remark') this.editRemark();
      },
      error: (error: unknown) => this.loadError.set(getHttpErrorMessage(error, 'Unable to load this student.')),
    });
  }

  resultOf({ isAbsent, marks, passMarks }: StudentResult): 'Pass' | 'Fail' | 'Absent' {
    if (isAbsent || marks === null) return 'Absent';
    return marks >= passMarks ? 'Pass' : 'Fail';
  }

  editRemark(): void {
    this.draft.set(this.myRemark());
    this.saveError.set('');
    this.isEditing.set(true);
  }

  /** An empty remark removes the saved one. */
  saveRemark(): void {
    if (!this.canSave()) return;
    const remark = this.draft().trim();
    this.isSaving.set(true);
    this.saveError.set('');

    this.performanceService
      .saveRemark(this.studentId, remark)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: ({ data }) => {
          this.student.set(data);
          this.isEditing.set(false);
          this.toaster.success(remark ? `Remark saved for ${data.name}.` : `Remark removed for ${data.name}.`);
        },
        // The typed remark stays on screen, so nothing is lost when a save fails.
        error: (error: unknown) =>
          this.saveError.set(getHttpErrorMessage(error, 'Unable to save the remark. Please try again.')),
      });
  }
}
