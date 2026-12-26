import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, finalize } from 'rxjs';
import { ApiResponse } from '@app/core/models/api-response.model';
import {
  EXAM_NOTE_MAX_LENGTH,
  EXAM_PAPER_STATUS_LABELS,
  EXAM_REMARK_MAX_LENGTH,
  PaperMarks,
} from '@app/core/models/exam.model';
import { ExamsService } from '@app/core/services/exams.service';
import { ToastService } from '@app/core/services/toast.service';
import { classLabel, formatTime } from '@app/features/admin/schedules/schedule.utils';
import { formatRollNo, initials } from '@app/features/teacher/pages/attendance/teacher-attendance.utils';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import { markError } from '../exam.utils';

/** `marks` stays text while typing, so "7." or a mistake is not lost. */
interface MarkRow {
  studentId: string;
  rollNo: string;
  name: string;
  marks: string;
  isAbsent: boolean;
  remark: string;
}

type Action = 'save' | 'submit' | 'approve' | 'return';

/**
 * Result of one paper. Route data `isReview` picks the side: teachers enter
 * and submit marks, admins read them and approve or return them.
 */
@Component({
  selector: 'app-paper-marks',
  standalone: true,
  imports: [DatePipe, RouterLink],
  templateUrl: './paper-marks.html',
  styleUrl: './paper-marks.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaperMarksComponent {
  private readonly examsService = inject(ExamsService);
  private readonly toaster = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute).snapshot;

  private readonly paperId = Number(this.route.paramMap.get('paperId'));
  readonly isReview = this.route.data['isReview'] === true;

  readonly statusLabels = EXAM_PAPER_STATUS_LABELS;
  readonly remarkMaxLength = EXAM_REMARK_MAX_LENGTH;
  readonly noteMaxLength = EXAM_NOTE_MAX_LENGTH;
  readonly initials = initials;
  readonly formatRollNo = formatRollNo;
  readonly formatTime = formatTime;

  readonly paper = signal<PaperMarks | null>(null);
  readonly rows = signal<MarkRow[]>([]);
  readonly isDirty = signal(false);
  readonly loadError = signal('');
  readonly actionError = signal('');
  readonly pending = signal<Action | null>(null);
  readonly isReturning = signal(false);
  readonly note = signal('');

  readonly title = computed(() => {
    const paper = this.paper();
    return paper ? `${classLabel(paper.className, paper.section)} · ${paper.subject}` : '';
  });
  readonly canEdit = computed(() => !this.isReview && !!this.paper()?.canEnterMarks);
  readonly entered = computed(() => this.rows().filter(({ marks, isAbsent }) => isAbsent || !!marks.trim()));
  readonly missingCount = computed(() => this.rows().length - this.entered().length);
  readonly hasErrors = computed(() => this.rows().some((row) => !!this.errorOf(row)));
  readonly canSubmit = computed(
    () => !this.pending() && this.rows().length > 0 && !this.missingCount() && !this.hasErrors(),
  );
  /** Absent students are left out of the average. */
  readonly stats = computed(() => {
    const pass = this.paper()?.passMarks ?? 0;
    const marks = this.entered()
      .filter((row) => !row.isAbsent && !this.errorOf(row))
      .map((row) => Number(row.marks));
    const passed = marks.filter((mark) => mark >= pass).length;
    return {
      passed,
      failed: marks.length - passed,
      absent: this.rows().filter(({ isAbsent }) => isAbsent).length,
      average: marks.length ? marks.reduce((sum, mark) => sum + mark, 0) / marks.length : null,
    };
  });

  constructor() {
    this.load();
  }

  load(): void {
    this.loadError.set('');
    this.examsService
      .getPaperMarks(this.paperId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => this.show(data),
        error: (error: unknown) => this.loadError.set(getHttpErrorMessage(error, 'Unable to load this paper.')),
      });
  }

  editRow(studentId: string, change: Partial<MarkRow>): void {
    this.rows.update((rows) => rows.map((row) => (row.studentId === studentId ? { ...row, ...change } : row)));
    this.isDirty.set(true);
  }

  errorOf(row: MarkRow): string {
    return row.isAbsent ? '' : markError(row.marks, this.paper()?.totalMarks ?? 0);
  }

  resultOf(row: MarkRow): 'Pass' | 'Fail' | 'Absent' | '' {
    if (row.isAbsent) return 'Absent';
    if (!row.marks.trim() || this.errorOf(row)) return '';
    return Number(row.marks) >= (this.paper()?.passMarks ?? 0) ? 'Pass' : 'Fail';
  }

  saveMarks(submit: boolean): void {
    if (this.pending() || this.hasErrors() || (submit && !this.canSubmit())) return;
    const entries = this.entered().map(({ studentId, marks, isAbsent, remark }) => ({
      studentId,
      marks: isAbsent ? null : Number(marks),
      isAbsent,
      ...(remark.trim() ? { remark: remark.trim() } : {}),
    }));
    this.run(
      submit ? 'submit' : 'save',
      this.examsService.savePaperMarks(this.paperId, { submit, entries }),
      submit ? `${this.title()} result submitted to the admin.` : 'Marks saved. You can finish them later.',
    );
  }

  approve(): void {
    this.run('approve', this.examsService.approveResult(this.paperId), `${this.title()} result approved.`);
  }

  returnResult(): void {
    const note = this.note().trim();
    if (!note) return;
    this.run(
      'return',
      this.examsService.returnResult(this.paperId, note),
      `${this.title()} returned to ${this.paper()?.teacherName}. An email is on its way.`,
    );
  }

  private run(action: Action, request$: Observable<ApiResponse<PaperMarks>>, message: string): void {
    if (this.pending()) return;
    this.pending.set(action);
    this.actionError.set('');
    request$
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.pending.set(null)),
      )
      .subscribe({
        next: ({ data }) => {
          this.show(data);
          this.toaster.success(message);
        },
        // The typed marks stay on screen, so nothing is lost when a save fails.
        error: (error: unknown) =>
          this.actionError.set(getHttpErrorMessage(error, 'Something went wrong. Please try again.')),
      });
  }

  private show(paper: PaperMarks): void {
    this.paper.set(paper);
    this.rows.set(
      paper.students.map(({ marks, remark, ...student }) => ({
        ...student,
        marks: marks === null ? '' : String(marks),
        remark: remark ?? '',
      })),
    );
    this.isDirty.set(false);
    this.isReturning.set(false);
    this.note.set('');
  }
}
