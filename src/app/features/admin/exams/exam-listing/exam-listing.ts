import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatMenuModule } from '@angular/material/menu';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, Subscription, debounceTime, distinctUntilChanged, finalize, map } from 'rxjs';
import {
  EXAM_PAPER_STATUS_LABELS,
  Exam,
  ExamPaper,
  ExamPaperStatus,
  ExamSummary,
} from '@app/core/models/exam.model';
import { ExamsService } from '@app/core/services/exams.service';
import { ToastService } from '@app/core/services/toast.service';
import { initials } from '@app/features/teacher/pages/attendance/teacher-attendance.utils';
import { toDateKey } from '@app/shared/utlis/date.util';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import { classLabel } from '../../schedules/schedule.utils';
import { AssignTeacherComponent } from '../assign-teacher/assign-teacher';

const PAGE_SIZE = 10;
const VISIBLE_EXAMS = 5;

/** Admin exams page: pick an exam, then track its papers class by class. */
@Component({
  selector: 'app-exam-listing',
  standalone: true,
  imports: [DatePipe, MatMenuModule, RouterLink, AssignTeacherComponent],
  templateUrl: './exam-listing.html',
  styleUrl: './exam-listing.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExamListingComponent {
  private readonly examsService = inject(ExamsService);
  private readonly toaster = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly statusLabels = EXAM_PAPER_STATUS_LABELS;
  readonly statusFilters: { value: ExamPaperStatus | ''; label: string }[] = [
    { value: '', label: 'All' },
    ...(Object.keys(EXAM_PAPER_STATUS_LABELS) as ExamPaperStatus[]).map((value) => ({
      value,
      label: EXAM_PAPER_STATUS_LABELS[value],
    })),
  ];
  readonly classLabel = classLabel;
  readonly initials = initials;

  readonly exams = signal<Exam[]>([]);
  readonly examId = signal<number | null>(null);
  readonly summary = signal<ExamSummary | null>(null);
  readonly papers = signal<ExamPaper[]>([]);
  readonly page = signal(1);
  readonly total = signal(0);
  readonly totalPages = signal(0);
  readonly search = signal('');
  readonly classId = signal('');
  readonly subject = signal('');
  readonly status = signal<ExamPaperStatus | ''>('');

  readonly isLoadingExams = signal(true);
  readonly isLoadingPapers = signal(false);
  readonly examsError = signal('');
  readonly papersError = signal('');
  readonly assigning = signal<ExamPaper | null>(null);
  readonly isConfirmingDelete = signal(false);
  readonly isDeleting = signal(false);

  readonly exam = computed(() => this.exams().find(({ id }) => id === this.examId()) ?? null);
  readonly recentExams = computed(() => this.exams().slice(0, VISIBLE_EXAMS));
  readonly olderExams = computed(() => this.exams().slice(VISIBLE_EXAMS));
  readonly isOlderSelected = computed(() => this.olderExams().some(({ id }) => id === this.examId()));
  readonly unassigned = computed(() => {
    const totals = this.summary()?.totals;
    return totals ? totals.papers - totals.assigned : 0;
  });
  readonly hasStarted = computed(() => (this.exam()?.startDate ?? '') <= toDateKey(new Date()));
  readonly submittedPercent = computed(() => {
    const totals = this.summary()?.totals;
    return totals?.papers ? Math.round((totals.submitted / totals.papers) * 100) : 0;
  });
  readonly hasFilters = computed(() => !!(this.search() || this.classId() || this.subject() || this.status()));
  readonly firstResult = computed(() => (this.page() - 1) * PAGE_SIZE + 1);
  readonly lastResult = computed(() => Math.min(this.page() * PAGE_SIZE, this.total()));

  /** Rows arrive ordered by class, so a new class simply starts a new group. */
  readonly groups = computed(() => {
    const classes = new Map(this.summary()?.classes.map((item) => [item.classId, item]));
    const groups: { classId: string; label: string; meta: string; papers: ExamPaper[] }[] = [];
    for (const paper of this.papers()) {
      const last = groups[groups.length - 1];
      if (last?.classId === paper.classId) {
        last.papers.push(paper);
        continue;
      }
      const info = classes.get(paper.classId);
      groups.push({
        classId: paper.classId,
        label: classLabel(paper.className, paper.section),
        meta: info
          ? `${info.students} ${info.students === 1 ? 'student' : 'students'} · ${info.assigned} of ${info.papers} assigned`
          : '',
        papers: [paper],
      });
    }
    return groups;
  });

  private readonly searchChanges = new Subject<string>();
  private papersRequest?: Subscription;
  private summaryRequest?: Subscription;

  constructor() {
    this.searchChanges
      .pipe(
        debounceTime(300),
        map((value) => value.trim()),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((value) => {
        this.search.set(value);
        this.loadPapers(1);
      });
    this.loadExams();
  }

  loadExams(): void {
    this.isLoadingExams.set(true);
    this.examsError.set('');
    this.examsService
      .getExams()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoadingExams.set(false)),
      )
      .subscribe({
        next: ({ data }) => {
          this.exams.set(data);
          const linkedId = Number(this.route.snapshot.queryParamMap.get('examId'));
          const exam = data.find(({ id }) => id === linkedId) ?? data[0];
          if (exam) this.selectExam(exam.id);
          else this.examId.set(null);
        },
        error: (error: unknown) => this.examsError.set(getHttpErrorMessage(error, 'Unable to load exams.')),
      });
  }

  /** The id is kept in the URL, so a refresh or "back" returns to the same exam. */
  selectExam(id: number): void {
    if (id === this.examId()) return;
    this.examId.set(id);
    this.assigning.set(null);
    this.isConfirmingDelete.set(false);
    this.classId.set('');
    this.subject.set('');
    this.status.set('');
    void this.router.navigate([], { relativeTo: this.route, queryParams: { examId: id }, replaceUrl: true });

    this.summary.set(null);
    this.papers.set([]);
    this.loadSummary();
    this.loadPapers(1);
  }

  onSearch(value: string): void {
    this.searchChanges.next(value);
  }

  setClass(classId: string): void {
    this.classId.set(classId);
    this.loadPapers(1);
  }

  setSubject(subject: string): void {
    this.subject.set(subject);
    this.loadPapers(1);
  }

  setStatus(status: ExamPaperStatus | ''): void {
    this.status.set(status);
    this.loadPapers(1);
  }

  loadPapers(page: number): void {
    const examId = this.examId();
    if (examId === null) return;
    this.papersRequest?.unsubscribe();
    this.isLoadingPapers.set(true);
    this.papersError.set('');

    this.papersRequest = this.examsService
      .getExamPapers(examId, {
        page,
        limit: PAGE_SIZE,
        search: this.search(),
        classId: this.classId(),
        subject: this.subject(),
        status: this.status() || undefined,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoadingPapers.set(false)),
      )
      .subscribe({
        next: ({ data }) => {
          // The last row of the last page can leave a filter after it is assigned.
          if (!data.items.length && page > 1) {
            this.loadPapers(Math.max(1, data.totalPages));
            return;
          }
          this.papers.set(data.items);
          this.page.set(data.page);
          this.total.set(data.total);
          this.totalPages.set(data.totalPages);
        },
        error: (error: unknown) => {
          this.papers.set([]);
          this.total.set(0);
          this.papersError.set(getHttpErrorMessage(error, 'Unable to load the exam papers.'));
        },
      });
  }

  onAssigned(): void {
    this.assigning.set(null);
    this.loadSummary();
    this.loadPapers(this.page());
  }

  deleteExam(): void {
    const exam = this.exam();
    if (!exam || this.isDeleting()) return;
    this.isDeleting.set(true);
    this.examsService
      .deleteExam(exam.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.isDeleting.set(false);
          this.isConfirmingDelete.set(false);
        }),
      )
      .subscribe({
        next: () => {
          this.toaster.success(`${exam.name} deleted.`);
          this.examId.set(null);
          this.summary.set(null);
          this.loadExams();
        },
        // The reason is already shown by the global ErrorInterceptor toast.
        error: () => undefined,
      });
  }

  private loadSummary(): void {
    const examId = this.examId();
    if (examId === null) return;
    this.summaryRequest?.unsubscribe();
    this.summaryRequest = this.examsService
      .getExamSummary(examId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => this.summary.set(data),
        // Cards show "—"; the interceptor has already told the user why.
        error: () => this.summary.set(null),
      });
  }
}
