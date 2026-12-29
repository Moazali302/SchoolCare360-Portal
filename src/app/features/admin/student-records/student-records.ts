import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ColDef } from 'ag-grid-community';
import { Subject, Subscription, debounceTime, distinctUntilChanged, finalize, map } from 'rxjs';
import {
  FEE_STATUS_LABELS,
  PERFORMANCE_STATUS_LABELS,
  PerformanceStatus,
  STUDENT_STATUS_LABELS,
  StudentFeeStatus,
  StudentRecord,
  StudentRecordFilters,
  StudentRecordsSummary,
} from '@app/core/models/student-performance.model';
import { StudentClassOption } from '@app/core/models/student.model';
import { AdminStudentsService } from '@app/core/services/admin-students.service';
import { StudentPerformanceService } from '@app/core/services/student-performance.service';
import { ToastService } from '@app/core/services/toast.service';
import { classLabel } from '@app/features/admin/schedules/schedule.utils';
import {
  AgGridTableComponent,
  COMPACT_ROW_HEIGHT,
} from '@app/shared/components/ag-grid-table/ag-grid-table';
import { AvatarNameCellRendererComponent } from '@app/shared/components/data-grid/avatar-name-cell-renderer.component';
import { ProgressCellRendererComponent } from '@app/shared/components/data-grid/progress-cell-renderer.component';
import {
  RowActionsCellRendererComponent,
  RowActionsParams,
} from '@app/shared/components/data-grid/rowaction';
import {
  StatusBadgeCellRendererComponent,
  StatusBadgeColor,
} from '@app/shared/components/data-grid/status-badge-cell-renderer.component';
import { downloadCsv } from '@app/shared/utlis/csv-export.util';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';

const PAGE_SIZE = 10;

const GOOD: StatusBadgeColor = { bg: '#dcf4e6', text: '#17693f', dot: '#17693f' };
const INFO: StatusBadgeColor = { bg: '#e4eafe', text: '#263c9c', dot: '#263c9c' };
const WARN: StatusBadgeColor = { bg: '#fef1c9', text: '#7a5600', dot: '#7a5600' };
const BAD: StatusBadgeColor = { bg: '#fde3df', text: '#a62b1f', dot: '#a62b1f' };

/** Keyed in lower case, as the badge renderer looks them up. */
const BADGE_COLORS: Record<string, StatusBadgeColor> = {
  paid: GOOD,
  partial: WARN,
  pending: WARN,
  overdue: BAD,
  excelling: GOOD,
  on_track: INFO,
  needs_attention: BAD,
  active: GOOD,
  struckoff: BAD,
  passout: INFO,
};

const formatPkr = (amount: number): string => `PKR ${amount.toLocaleString('en-US')}`;

/** Column showing a status as a coloured pill with its readable label. */
const badgeColumn = <K extends keyof StudentRecord>(
  headerName: string,
  field: K,
  labels: Record<StudentRecord[K] & string, string>,
  minWidth: number,
): ColDef<StudentRecord> => ({
  headerName,
  field: field as ColDef<StudentRecord>['field'],
  minWidth,
  sortable: false,
  valueFormatter: ({ value }) => labels[value as StudentRecord[K] & string] ?? '',
  cellRenderer: StatusBadgeCellRendererComponent,
  cellRendererParams: { colorMap: BADGE_COLORS, showDot: false },
});

/** Attendance, marks and fees of every student; searched, filtered and paged by the API. */
@Component({
  selector: 'app-student-records',
  standalone: true,
  imports: [AgGridTableComponent, RouterLink],
  templateUrl: './student-records.html',
  styleUrl: './student-records.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudentRecordsComponent {
  private readonly performanceService = inject(StudentPerformanceService);
  private readonly studentsService = inject(AdminStudentsService);
  private readonly toaster = inject(ToastService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly rowHeight = COMPACT_ROW_HEIGHT;
  readonly feeLabels = FEE_STATUS_LABELS;
  readonly feeStatuses = Object.keys(FEE_STATUS_LABELS) as StudentFeeStatus[];
  readonly performanceLabels = PERFORMANCE_STATUS_LABELS;
  readonly performanceStatuses = Object.keys(PERFORMANCE_STATUS_LABELS) as PerformanceStatus[];

  readonly summary = signal<StudentRecordsSummary | null>(null);
  readonly classes = signal<StudentClassOption[]>([]);
  readonly records = signal<StudentRecord[]>([]);
  readonly page = signal(1);
  readonly total = signal(0);
  readonly totalPages = signal(0);
  readonly filters = signal<StudentRecordFilters>({});
  readonly isLoading = signal(false);
  readonly isExporting = signal(false);
  readonly errorMessage = signal('');

  readonly hasFilters = computed(() => Object.values(this.filters()).some(Boolean));
  readonly firstResult = computed(() => (this.page() - 1) * PAGE_SIZE + 1);
  readonly lastResult = computed(() => Math.min(this.page() * PAGE_SIZE, this.total()));

  /** Rows are ordered by the API, so column sorting is off. */
  readonly columnDefs: ColDef<StudentRecord>[] = [
    {
      headerName: 'Student',
      field: 'name',
      minWidth: 190,
      sortable: false,
      cellRenderer: AvatarNameCellRendererComponent,
    },
    {
      headerName: 'Class',
      valueGetter: ({ data }) => (data ? this.classOf(data) : ''),
      minWidth: 80,
      sortable: false,
    },
    { headerName: 'Roll no', field: 'rollNo', minWidth: 85, sortable: false },
    {
      headerName: 'Attendance',
      field: 'attendancePercent',
      minWidth: 160,
      sortable: false,
      cellRenderer: ProgressCellRendererComponent,
    },
    {
      headerName: 'Avg. marks',
      field: 'marksPercent',
      minWidth: 125,
      sortable: false,
      valueFormatter: ({ value }) => (typeof value === 'number' ? `${value}%` : '—'),
    },
    {
      headerName: 'Monthly fee',
      field: 'monthlyFee',
      minWidth: 140,
      sortable: false,
      valueFormatter: ({ value }) => (value ? formatPkr(value) : '—'),
    },
    badgeColumn('Fees', 'feeStatus', FEE_STATUS_LABELS, 105),
    badgeColumn('Performance', 'status', PERFORMANCE_STATUS_LABELS, 165),
    badgeColumn('Status', 'studentStatus', STUDENT_STATUS_LABELS, 110),
    {
      headerName: 'Actions',
      width: 90,
      flex: 0,
      resizable: false,
      sortable: false,
      pinned: 'right',
      cellRenderer: RowActionsCellRendererComponent,
      cellRendererParams: {
        viewLabel: 'View detail',
        onView: (record) => this.openStudent(record),
        onEdit: ({ id }) => void this.router.navigate(['/admin/students', id, 'edit']),
      } as Partial<RowActionsParams<StudentRecord>>,
    },
  ];

  private readonly searchChanges = new Subject<string>();
  private request?: Subscription;

  constructor() {
    this.searchChanges
      .pipe(
        debounceTime(300),
        map((value) => value.trim()),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((search) => this.setFilter({ search }));
    this.loadClasses();
    this.reload();
  }

  onSearch(value: string): void {
    this.searchChanges.next(value);
  }

  setFilter(change: StudentRecordFilters): void {
    this.filters.update((filters) => ({ ...filters, ...change }));
    this.loadPage(1);
  }

  reload(): void {
    this.loadSummary();
    this.loadPage(this.page());
  }

  loadPage(page: number): void {
    this.request?.unsubscribe();
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.request = this.performanceService
      .getRecords({ ...this.filters(), page, limit: PAGE_SIZE })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: ({ data }) => {
          this.records.set(data.items);
          this.page.set(data.page);
          this.total.set(data.total);
          this.totalPages.set(data.totalPages);
        },
        error: (error: unknown) =>
          this.errorMessage.set(getHttpErrorMessage(error, 'Unable to load the student records.')),
      });
  }

  openStudent({ id }: StudentRecord): void {
    void this.router.navigate(['/admin/students', id]);
  }

  classOf({ className, section }: StudentRecord): string {
    return className ? classLabel(className, section ?? '') : '—';
  }

  optionLabel({ name, section }: StudentClassOption): string {
    return section ? classLabel(name, section) : name;
  }

  /** Exports every record matching the current filters, not only this page. */
  exportCsv(): void {
    if (this.isExporting()) return;
    this.isExporting.set(true);
    this.performanceService
      .getAllRecords(this.filters())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isExporting.set(false)),
      )
      .subscribe({
        next: (records) => {
          downloadCsv(
            'student-records.csv',
            [
              { header: 'Student', value: ({ name }) => name },
              { header: 'Class', value: (record) => this.classOf(record) },
              { header: 'Roll No', value: ({ rollNo }) => rollNo },
              { header: 'Attendance %', value: ({ attendancePercent }) => attendancePercent ?? '' },
              { header: 'Average marks %', value: ({ marksPercent }) => marksPercent ?? '' },
              { header: 'Monthly fee', value: ({ monthlyFee }) => monthlyFee },
              { header: 'Fees', value: ({ feeStatus }) => FEE_STATUS_LABELS[feeStatus] },
              { header: 'Performance', value: ({ status }) => PERFORMANCE_STATUS_LABELS[status] },
              {
                header: 'Status',
                value: ({ studentStatus }) => STUDENT_STATUS_LABELS[studentStatus],
              },
            ],
            records,
          );
          this.toaster.success(
            `${records.length} ${records.length === 1 ? 'record' : 'records'} exported.`,
          );
        },
        // The error interceptor already shows the message.
        error: () => undefined,
      });
  }

  setStatus(value: '' | 'true' | 'false'): void {
    this.setFilter({ isActive: value || undefined });
  }

  /** The cards stay empty when this fails; the grid below reports its own error. */
  private loadSummary(): void {
    this.performanceService
      .getRecordsSummary()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: ({ data }) => this.summary.set(data), error: () => undefined });
  }

  private loadClasses(): void {
    this.studentsService
      .getClassOptions()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (classes) => this.classes.set(classes), error: () => undefined });
  }
}
