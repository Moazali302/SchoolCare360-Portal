import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { formatDate } from '@angular/common';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ColDef } from 'ag-grid-community';
import { Subscription, finalize } from 'rxjs';
import { EXAM_PAPER_STATUS_LABELS, ExamPaper, ExamPaperStatus } from '@app/core/models/exam.model';
import { ExamsService } from '@app/core/services/exams.service';
import { classLabel, formatTime } from '@app/features/admin/schedules/schedule.utils';
import { AgGridTableComponent, COMPACT_ROW_HEIGHT } from '@app/shared/components/ag-grid-table/ag-grid-table';
import { RowActionsCellRendererComponent, RowActionsParams } from '@app/shared/components/data-grid/rowaction';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';

const PAGE_SIZE = 10;

const STATUS_COLORS: Record<ExamPaperStatus, string> = {
  unassigned: '#a62b1f',
  assigned: '#263c9c',
  in_progress: '#7a5600',
  needs_review: '#6a35a8',
  approved: '#17693f',
};

/** Exam papers assigned to the logged-in teacher, latest exam first. */
@Component({
  selector: 'app-teacher-exams',
  standalone: true,
  imports: [AgGridTableComponent],
  templateUrl: './teacher-exams.component.html',
  styleUrl: './teacher-exams.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeacherExamsComponent {
  private readonly examsService = inject(ExamsService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly rowHeight = COMPACT_ROW_HEIGHT;
  readonly filters: { value: ExamPaperStatus | undefined; label: string }[] = [
    { value: undefined, label: 'All' },
    { value: 'assigned', label: 'To do' },
    { value: 'in_progress', label: 'In progress' },
    { value: 'needs_review', label: 'Submitted' },
    { value: 'approved', label: 'Approved' },
  ];
  readonly status = signal<ExamPaperStatus | undefined>(undefined);
  readonly papers = signal<ExamPaper[]>([]);
  readonly page = signal(1);
  readonly total = signal(0);
  readonly totalPages = signal(0);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');

  /** Rows are paged and ordered by the API, so column sorting is off. */
  readonly columnDefs: ColDef<ExamPaper>[] = [
    { headerName: 'Exam', field: 'examName', sortable: false, minWidth: 150 },
    {
      headerName: 'Class',
      sortable: false,
      valueGetter: ({ data }) => (data ? classLabel(data.className, data.section) : ''),
      cellStyle: { fontWeight: '600', color: '#172b57' },
      minWidth: 100,
    },
    { headerName: 'Subject', field: 'subject', sortable: false, minWidth: 130 },
    {
      headerName: 'Exam date',
      sortable: false,
      valueGetter: ({ data }) =>
        data ? `${formatDate(data.examDate, 'd MMM y', 'en-US')}, ${formatTime(data.startTime)}` : '',
      minWidth: 180,
    },
    {
      headerName: 'Marks entered',
      sortable: false,
      valueGetter: ({ data }) => (data ? `${data.marksEntered} / ${data.totalStudents}` : ''),
      minWidth: 120,
    },
    {
      headerName: 'Result due',
      field: 'resultDueDate',
      sortable: false,
      valueFormatter: ({ value }) => (value ? formatDate(value, 'd MMM y', 'en-US') : ''),
      minWidth: 120,
    },
    {
      headerName: 'Status',
      field: 'status',
      sortable: false,
      valueFormatter: ({ value }) => EXAM_PAPER_STATUS_LABELS[value as ExamPaperStatus] ?? '',
      cellStyle: ({ value }) => ({ fontWeight: '600', color: STATUS_COLORS[value as ExamPaperStatus] }),
      minWidth: 120,
    },
    {
      headerName: 'Actions',
      width: 96,
      flex: 0,
      sortable: false,
      resizable: false,
      pinned: 'right',
      cellRenderer: RowActionsCellRendererComponent,
      cellRendererParams: {
        viewLabel: 'Open marks',
        onView: (row: ExamPaper) => void this.router.navigate(['/teacher/exams', row.id]),
      } as Partial<RowActionsParams<ExamPaper>>,
    },
  ];

  private request?: Subscription;

  constructor() {
    this.loadPage(1);
  }

  setStatus(status: ExamPaperStatus | undefined): void {
    this.status.set(status);
    this.loadPage(1);
  }

  loadPage(page: number): void {
    this.request?.unsubscribe();
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.request = this.examsService
      .getMyPapers({ page, limit: PAGE_SIZE, status: this.status() })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: ({ data }) => {
          this.papers.set(data.items);
          this.page.set(data.page);
          this.total.set(data.total);
          this.totalPages.set(data.totalPages);
        },
        error: (error: unknown) =>
          this.errorMessage.set(getHttpErrorMessage(error, 'Unable to load your exam papers.')),
      });
  }
}
