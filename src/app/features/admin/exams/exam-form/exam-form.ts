import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, forkJoin, of } from 'rxjs';
import {
  EXAM_MAX_TOTAL_MARKS,
  EXAM_NAME_MAX_LENGTH,
  EXAM_SUBJECT_MAX_LENGTH,
  EXAM_TYPES,
  ExamDetail,
  ExamStatus,
  ExamType,
} from '@app/core/models/exam.model';
import { StudentClassOption } from '@app/core/models/student.model';
import { AdminStudentsService } from '@app/core/services/admin-students.service';
import { AdminTeachersService } from '@app/core/services/admin-teachers.service';
import { ExamsService } from '@app/core/services/exams.service';
import { ToastService } from '@app/core/services/toast.service';
import {
  PaperDraft,
  PaperField,
  copyPapers,
  fillEmptyDates,
  newPaper,
  toDraft,
  toPayload,
  validateExam,
  withExamDate,
} from '@app/features/exams/exam.utils';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import { classLabel, naturalCompare } from '../../schedules/schedule.utils';

const MAX_NAMED_PAPERS = 3;

interface ClassOption {
  id: string;
  label: string;
  subjects: string[];
}

interface TeacherOption {
  id: number;
  name: string;
}

/** Creates or edits an exam: details, classes, and the date sheet of each class. */
@Component({
  selector: 'app-exam-form',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './exam-form.html',
  styleUrl: './exam-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExamFormComponent {
  private readonly examsService = inject(ExamsService);
  private readonly studentsService = inject(AdminStudentsService);
  private readonly teachersService = inject(AdminTeachersService);
  private readonly toaster = inject(ToastService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private readonly idParam = inject(ActivatedRoute).snapshot.paramMap.get('id');
  readonly examId = this.idParam === null ? null : Number(this.idParam);

  readonly types = EXAM_TYPES;
  readonly nameMaxLength = EXAM_NAME_MAX_LENGTH;
  readonly subjectMaxLength = EXAM_SUBJECT_MAX_LENGTH;
  readonly maxTotalMarks = EXAM_MAX_TOTAL_MARKS;

  readonly name = signal('');
  readonly type = signal<ExamType>('mid_term');
  readonly startDate = signal('');
  readonly endDate = signal('');
  readonly classIds = signal<string[]>([]);
  readonly papers = signal<Record<string, PaperDraft[]>>({});
  readonly activeClassId = signal('');
  /** Status on the server; a published exam cannot become a draft again. */
  readonly savedStatus = signal<ExamStatus | null>(null);

  readonly classes = signal<ClassOption[]>([]);
  readonly teachers = signal<TeacherOption[]>([]);
  readonly isLoading = signal(true);
  readonly loadError = signal('');
  readonly savingAs = signal<ExamStatus | null>(null);
  readonly saveError = signal('');
  readonly showErrors = signal(false);

  readonly isPublished = computed(() => this.savedStatus() === 'published');
  readonly selectedClasses = computed(() => this.classes().filter(({ id }) => this.classIds().includes(id)));
  readonly activeClass = computed(() => this.selectedClasses().find(({ id }) => id === this.activeClassId()) ?? null);
  readonly activePapers = computed(() => this.papers()[this.activeClassId()] ?? []);

  private readonly validation = computed(() =>
    validateExam({
      name: this.name(),
      startDate: this.startDate(),
      endDate: this.endDate(),
      classIds: this.classIds(),
      papers: this.papers(),
    }),
  );
  /** Hidden until the first save attempt, then live. */
  readonly errors = computed(() => (this.showErrors() ? this.validation() : null));

  /** "8-A Science, 9-B Urdu and 2 more" */
  readonly unassignedText = computed(() => {
    const names = this.selectedClasses().flatMap(({ id, label }) =>
      (this.papers()[id] ?? [])
        .filter(({ subject, teacherId }) => subject.trim() && teacherId === null)
        .map(({ subject }) => `${label} ${subject.trim()}`),
    );
    const hidden = names.length - MAX_NAMED_PAPERS;
    const shown = names.slice(0, MAX_NAMED_PAPERS).join(', ');
    return hidden > 0 ? `${shown} and ${hidden} more` : shown;
  });

  constructor() {
    this.load();
  }

  load(): void {
    this.isLoading.set(true);
    this.loadError.set('');
    forkJoin({
      classes: this.studentsService.getClassOptions(),
      teachers: this.teachersService.getAllMatchingTeachers({ status: 'active' }),
      exam: this.examId === null ? of(null) : this.examsService.getExam(this.examId),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: ({ classes, teachers, exam }) => {
          this.classes.set(toClassOptions(classes));
          this.teachers.set(teachers.map(({ id, teacher_name }) => ({ id, name: teacher_name })));
          if (exam) this.prefill(exam.data);
        },
        error: (error: unknown) => this.loadError.set(getHttpErrorMessage(error, 'Unable to load the exam form.')),
      });
  }

  setStartDate(value: string): void {
    this.startDate.set(value);
    this.suggestDates();
  }

  setEndDate(value: string): void {
    this.endDate.set(value);
    this.suggestDates();
  }

  toggleClass(option: ClassOption): void {
    if (this.classIds().includes(option.id)) {
      if (this.papers()[option.id]?.some(({ hasMarks }) => hasMarks)) {
        this.toaster.warning(`${option.label} already has marks, so it cannot be removed.`);
        return;
      }
      this.classIds.update((ids) => ids.filter((id) => id !== option.id));
      if (this.activeClassId() === option.id) this.activeClassId.set(this.selectedClasses()[0]?.id ?? '');
      return;
    }

    // Rows typed before the class was unticked come back.
    if (!this.papers()[option.id]?.length) {
      const rows = option.subjects.length ? option.subjects.map((subject) => newPaper({ subject })) : [newPaper()];
      this.setPapers(option.id, fillEmptyDates(rows, this.startDate(), this.endDate()));
    }
    this.classIds.update((ids) => [...ids, option.id]);
    this.activeClassId.set(option.id);
  }

  addPaper(): void {
    const rows = [...this.activePapers(), newPaper()];
    this.setPapers(this.activeClassId(), fillEmptyDates(rows, this.startDate(), this.endDate()));
  }

  removePaper(key: number): void {
    this.setPapers(
      this.activeClassId(),
      this.activePapers().filter((paper) => paper.key !== key),
    );
  }

  editPaper(key: number, change: Partial<PaperDraft>): void {
    this.setPapers(
      this.activeClassId(),
      this.activePapers().map((paper) => (paper.key === key ? { ...paper, ...change } : paper)),
    );
  }

  setExamDate(paper: PaperDraft, examDate: string): void {
    this.editPaper(paper.key, withExamDate(paper, examDate));
  }

  copyToAll(): void {
    const source = this.activePapers();
    const targets = this.classIds().filter((id) => id !== this.activeClassId());
    this.papers.update((papers) => ({
      ...papers,
      ...Object.fromEntries(targets.map((id) => [id, copyPapers(source, papers[id] ?? [])])),
    }));
    this.toaster.success(
      `${this.activeClass()?.label} subjects copied to ${targets.length} ${targets.length === 1 ? 'class' : 'classes'}.`,
    );
  }

  errorOf(key: number, field: PaperField): string {
    return this.errors()?.papers[key]?.[field] ?? '';
  }

  hasClassError(classId: string): boolean {
    return !!this.errors()?.classIds.includes(classId);
  }

  toNumber(value: string): number | null {
    return value.trim() === '' ? null : Number(value);
  }

  save(status: ExamStatus): void {
    if (this.savingAs()) return;
    this.saveError.set('');
    this.showErrors.set(true);

    const { isValid, classIds } = this.validation();
    if (!isValid) {
      if (classIds.length && !classIds.includes(this.activeClassId())) this.activeClassId.set(classIds[0]);
      this.toaster.warning('Please fix the highlighted fields and try again.');
      return;
    }

    const payload = {
      name: this.name().trim(),
      type: this.type(),
      status,
      startDate: this.startDate(),
      endDate: this.endDate(),
      papers: this.classIds().flatMap((id) => (this.papers()[id] ?? []).map((paper) => toPayload(id, paper))),
    };
    const isUpdate = this.isPublished();
    const request$ =
      this.examId === null
        ? this.examsService.createExam(payload)
        : this.examsService.updateExam(this.examId, payload);

    this.savingAs.set(status);
    request$
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.savingAs.set(null)),
      )
      .subscribe({
        next: ({ data }) => {
          this.toaster.success(
            status === 'draft'
              ? `${data.name} saved as draft.`
              : isUpdate
                ? `${data.name} updated. Teachers with changed papers will get an email.`
                : `${data.name} published. Assigned teachers will get an email.`,
          );
          void this.router.navigate(['/admin/exams'], { queryParams: { examId: data.id } });
        },
        error: (error: unknown) =>
          this.saveError.set(getHttpErrorMessage(error, 'Unable to save the exam. Please try again.')),
      });
  }

  private suggestDates(): void {
    this.papers.update((papers) =>
      Object.fromEntries(
        Object.entries(papers).map(([id, rows]) => [id, fillEmptyDates(rows, this.startDate(), this.endDate())]),
      ),
    );
  }

  private setPapers(classId: string, rows: PaperDraft[]): void {
    this.papers.update((papers) => ({ ...papers, [classId]: rows }));
  }

  private prefill(exam: ExamDetail): void {
    this.name.set(exam.name);
    this.type.set(exam.type);
    this.startDate.set(exam.startDate);
    this.endDate.set(exam.endDate);
    this.savedStatus.set(exam.status);

    const papers: Record<string, PaperDraft[]> = {};
    for (const paper of exam.papers) (papers[paper.classId] ??= []).push(toDraft(paper));
    this.papers.set(papers);
    this.classIds.set(Object.keys(papers));
    this.activeClassId.set(this.selectedClasses()[0]?.id ?? '');

    // A teacher who has left since must still show on the papers they were given.
    const known = new Set(this.teachers().map(({ id }) => id));
    for (const { teacherId, teacherName } of exam.papers) {
      if (teacherId === null || known.has(teacherId)) continue;
      known.add(teacherId);
      this.teachers.update((teachers) => [...teachers, { id: teacherId, name: `${teacherName} (inactive)` }]);
    }
  }
}

function toClassOptions(classes: StudentClassOption[]): ClassOption[] {
  return classes
    .map(({ id, name, section, subjects }) => ({ id, label: classLabel(name, section), subjects: subjects ?? [] }))
    .sort((a, b) => naturalCompare(a.label, b.label));
}
