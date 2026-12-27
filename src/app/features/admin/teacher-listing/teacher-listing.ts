import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { A11yModule } from '@angular/cdk/a11y';
import { Router } from '@angular/router';
import { ColDef } from 'ag-grid-community';
import { Subject, Subscription, debounceTime, distinctUntilChanged, takeUntil } from 'rxjs';
import { ButtonComponent } from '@shared/components/button/button.component';
import { AgGridTableComponent } from '@app/shared/components/ag-grid-table/ag-grid-table';
import {
  RowAction,
  RowActionsCellRendererComponent,
  RowActionsParams,
} from '@app/shared/components/data-grid/rowaction';
import {
  StatusBadgeCellRendererComponent,
  StatusBadgeColor,
} from '@shared/components/data-grid/status-badge-cell-renderer.component';
import { SidenavComponent } from '@app/shared/components/sidenav.component/sidenav';
import { AddTeacherComponent, TeacherFormMode } from '../add-teacher/add-teacher';
import {
  AdminTeachersService,
  InvalidTeacherListResponseError,
} from '@app/core/services/admin-teachers.service';
import { ToastService } from '@app/core/services/toast.service';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import {
  TeacherAccountStatus,
  TeacherListItem,
  TeacherPage,
} from '@app/core/models/teacher.model';
import { downloadCsv } from '@app/shared/utlis/csv-export.util';
import { TeacherNameCellComponent } from './teacher-name-cell.component';

interface StatCard {
  label: string;
  value: number | string;
  note: string;
  tone: 'blue' | 'green' | 'yellow';
}

const ACCOUNT_STATUS_COLORS: Record<string, StatusBadgeColor> = {
  active: { bg: '#dcf5e6', text: '#146c40', dot: '#16a36a' },
  inactive: { bg: '#fde6e3', text: '#b03224', dot: '#e05252' },
};
const SUBJECT_COLOR: StatusBadgeColor = { bg: '#e4eafe', text: '#2a45b5', dot: '#2a45b5' };

@Component({
  selector: 'app-teacher-listing',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    A11yModule,
    ButtonComponent,
    AgGridTableComponent,
    SidenavComponent,
    AddTeacherComponent,
  ],
  templateUrl: './teacher-listing.html',
  styleUrl: './teacher-listing.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeacherListingComponent implements OnInit, OnDestroy {
  readonly rowHeight = 65;

  readonly statusTabs: { value: TeacherAccountStatus | 'all'; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'active', label: 'Active' },
    { value: 'inactive', label: 'Inactive' },
  ];

  summary: TeacherPage['summary'] | null = null;
  teachers: TeacherListItem[] = [];
  availableSubjects: string[] = [];
  schoolName = '';
  page = 1;
  limit = 5;
  total = 0;
  totalPages = 0;
  isLoading = false;
  isExporting = false;
  hasError = false;
  errorMessage = '';

  searchTerm = '';
  subjectFilter = 'all';
  statusFilter: TeacherAccountStatus | 'all' = 'all';

  readonly columnDefs: ColDef<TeacherListItem>[] = [
    {
      field: 'teacher_name',
      headerName: 'Teacher',
      flex: 2.2,
      minWidth: 200,
      cellRenderer: TeacherNameCellComponent,
    },
    { field: 'qualification', headerName: 'Qualification', flex: 1.5, minWidth: 125 },
    {
      field: 'subject',
      headerName: 'Subject',
      flex: 1,
      minWidth: 112,
      cellRenderer: StatusBadgeCellRendererComponent,
      cellRendererParams: { fallbackColor: SUBJECT_COLOR, showDot: false },
    },
    {
      field: 'phone',
      headerName: 'Phone',
      flex: 1.1,
      minWidth: 150,
      valueFormatter: ({ value }) => formatPhone(value),
    },
    {
      field: 'account_status',
      headerName: 'Status',
      flex: 0.8,
      minWidth: 104,
      sortable: false,
      cellRenderer: StatusBadgeCellRendererComponent,
      cellRendererParams: { colorMap: ACCOUNT_STATUS_COLORS, showDot: false },
      valueFormatter: (params) => this.accountStatusLabel(params.value),
    },
    {
      colId: 'actions',
      headerName: '',
      width: 66,
      flex: 0,
      sortable: false,
      resizable: false,
      pinned: 'right',
      cellRenderer: RowActionsCellRendererComponent,
      cellRendererParams: {
        actions: (teacher) => this.rowActions(teacher),
      } as Partial<RowActionsParams<TeacherListItem>>,
    },
  ];

  isSidenavOpen = false;
  formMode: TeacherFormMode = 'create';
  selectedTeacher: TeacherListItem | null = null;
  /** "Assign subjects" opens the edit form at the subject field. */
  isAssigningSubject = false;
  /** The teacher whose deactivation the admin is asked to confirm. */
  teacherToDeactivate: TeacherListItem | null = null;
  isChangingStatus = false;
  private readonly searchChanges = new Subject<string>();
  private readonly destroy$ = new Subject<void>();
  private listRequest?: Subscription;
  private subjectRequest?: Subscription;
  private exportRequest?: Subscription;
  private statusRequest?: Subscription;

  constructor(
    private readonly teachersService: AdminTeachersService,
    private readonly toaster: ToastService,
    private readonly cdr: ChangeDetectorRef,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.searchChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe((search) => {
        this.searchTerm = search;
        this.page = 1;
        this.loadTeachers();
      });
    this.loadTeachers();
    this.loadAvailableSubjects();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.listRequest?.unsubscribe();
    this.subjectRequest?.unsubscribe();
    this.exportRequest?.unsubscribe();
    this.statusRequest?.unsubscribe();
  }

  loadTeachers(): void {
    this.listRequest?.unsubscribe();
    this.isLoading = true;
    this.hasError = false;

    this.listRequest = this.teachersService.getAllTeachers({
      page: this.page,
      limit: this.limit,
      ...this.activeFilters,
    }).subscribe({
      next: (res) => {
        // The last teacher of the last page can leave the list, e.g. by a status change.
        if (!res.data.items.length && res.data.totalPages > 0 && this.page > res.data.totalPages) {
          this.page = res.data.totalPages;
          this.loadTeachers();
          return;
        }
        this.isLoading = false;
        this.teachers = res.data.items;
        this.schoolName = res.data.items.find((teacher) => teacher.school_name)?.school_name ?? this.schoolName;
        this.page = res.data.page;
        this.limit = res.data.limit;
        this.total = res.data.total;
        this.totalPages = res.data.totalPages;
        this.summary = res.data.summary;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.isLoading = false;
        this.hasError = true;
        this.errorMessage = this.errorMessageFor(err);
        this.teachers = [];
        this.total = 0;
        this.totalPages = 0;
        this.summary = null;
        this.toaster.error(this.errorMessage);
        this.cdr.markForCheck();
      },
    });
  }

  get statCards(): StatCard[] {
    const { totalTeachers, activeTeachers, inactiveTeachers } = this.summary ?? {};
    const share = (count = 0) =>
      totalTeachers ? `${Math.round((count / totalTeachers) * 100)}% of staff` : '';
    return [
      { label: 'Total Teachers', value: totalTeachers ?? '—', note: this.schoolName, tone: 'blue' },
      { label: 'Active', value: activeTeachers ?? '—', note: share(activeTeachers), tone: 'green' },
      {
        label: 'Inactive',
        value: inactiveTeachers ?? '—',
        note: inactiveTeachers === 0 ? 'None' : share(inactiveTeachers),
        tone: 'yellow',
      },
    ];
  }

  get activeFilters(): { search?: string; subject?: string; status?: TeacherAccountStatus } {
    return {
      search: this.searchTerm.trim() || undefined,
      subject: this.subjectFilter === 'all' ? undefined : this.subjectFilter,
      status: this.statusFilter === 'all' ? undefined : this.statusFilter,
    };
  }

  get firstResult(): number {
    return this.total === 0 ? 0 : (this.page - 1) * this.limit + 1;
  }

  get lastResult(): number {
    return Math.min(this.page * this.limit, this.total);
  }

  get visiblePages(): number[] {
    const count = Math.min(3, this.totalPages);
    const start = Math.max(1, Math.min(this.page - 1, this.totalPages - count + 1));
    return Array.from({ length: count }, (_, index) => start + index);
  }

  onSearchChange(value: string): void {
    this.searchTerm = value;
    this.searchChanges.next(value);
  }

  onSubjectFilterChange(value: string): void {
    this.subjectFilter = value;
    this.page = 1;
    this.loadTeachers();
  }

  onStatusFilterChange(value: TeacherAccountStatus | 'all'): void {
    this.statusFilter = value;
    this.page = 1;
    this.loadTeachers();
  }

  onLimitChange(event: Event): void {
    this.limit = Number((event.target as HTMLSelectElement).value);
    this.page = 1;
    this.loadTeachers();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages || page === this.page || this.isLoading) return;
    this.page = page;
    this.loadTeachers();
  }

  openAddTeacher(): void {
    void this.router.navigate(['/admin/teachers/add']);
  }

  onViewTeacher(teacher: TeacherListItem): void {
    this.isAssigningSubject = false;
    this.formMode = 'view';
    this.selectedTeacher = teacher;
    this.isSidenavOpen = true;
  }

  onEditTeacher(teacher: TeacherListItem, isAssigningSubject = false): void {
    this.isAssigningSubject = isAssigningSubject;
    this.formMode = 'edit';
    this.selectedTeacher = teacher;
    this.isSidenavOpen = true;
  }

  closeSidenav(): void {
    this.isSidenavOpen = false;
  }

  rowActions(teacher: TeacherListItem): RowAction[] {
    // The menu opens inside the grid, so this component has to be marked for a check.
    const action = (label: string, run: () => void, isDanger = false): RowAction => ({
      label,
      isDanger,
      run: () => {
        run();
        this.cdr.markForCheck();
      },
    });
    return [
      action('View profile', () => this.onViewTeacher(teacher)),
      action('Edit teacher', () => this.onEditTeacher(teacher)),
      action('Assign subjects', () => this.onEditTeacher(teacher, true)),
      teacher.account_status === 'active'
        ? action('Deactivate', () => (this.teacherToDeactivate = teacher), true)
        : action('Activate', () => this.setActive(teacher, true)),
    ];
  }

  cancelDeactivate(): void {
    if (!this.isChangingStatus) this.teacherToDeactivate = null;
  }

  setActive(teacher: TeacherListItem, isActive: boolean): void {
    if (this.isChangingStatus) return;
    this.isChangingStatus = true;
    this.statusRequest = this.teachersService
      .updateTeacher(teacher.id, { is_active: isActive })
      .subscribe({
        next: () => {
          this.isChangingStatus = false;
          this.teacherToDeactivate = null;
          this.toaster.success(`${teacher.teacher_name} ${isActive ? 'activated' : 'deactivated'}.`);
          this.loadTeachers();
          this.cdr.markForCheck();
        },
        error: (error: unknown) => {
          this.isChangingStatus = false;
          this.teacherToDeactivate = null;
          // The error interceptor already shows a toast for failed requests.
          if (!(error instanceof HttpErrorResponse)) this.toaster.error(this.errorMessageFor(error));
          this.cdr.markForCheck();
        },
      });
  }

  exportTeachers(): void {
    if (this.isExporting) return;
    this.exportRequest?.unsubscribe();
    this.isExporting = true;
    this.cdr.markForCheck();
    this.exportRequest = this.teachersService.getAllMatchingTeachers(this.activeFilters).subscribe({
      next: (rows) => {
        downloadCsv('teachers.csv', [
          { header: 'Teacher', value: (teacher) => teacher.teacher_name },
          { header: 'Qualification', value: (teacher) => teacher.qualification },
          { header: 'Subject', value: (teacher) => teacher.subject },
          { header: 'Email', value: (teacher) => teacher.email },
          { header: 'Phone', value: (teacher) => teacher.phone },
          { header: 'Status', value: (teacher) => this.accountStatusLabel(teacher.account_status) },
        ], rows);
        this.isExporting = false;
        this.toaster.success(`${rows.length} teacher${rows.length === 1 ? '' : 's'} exported.`);
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.isExporting = false;
        this.toaster.error(this.errorMessageFor(err));
        this.cdr.markForCheck();
      },
    });
  }

  accountStatusLabel(status: TeacherAccountStatus): string {
    return status === 'active' ? 'Active' : 'Inactive';
  }

  onTeacherSaved(): void {
    this.closeSidenav();
    this.loadTeachers();
  }

  private loadAvailableSubjects(): void {
    this.subjectRequest?.unsubscribe();
    this.subjectRequest = this.teachersService.getAllMatchingTeachers().subscribe({
      next: (rows) => {
        this.availableSubjects = [...new Set(rows.map((teacher) => teacher.subject).filter(Boolean))]
          .sort((left, right) => left.localeCompare(right));
        this.schoolName = rows.find((teacher) => teacher.school_name)?.school_name ?? this.schoolName;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.toaster.error(`Unable to load teacher subjects: ${this.errorMessageFor(err)}`);
      },
    });
  }

  private errorMessageFor(error: unknown): string {
    return error instanceof InvalidTeacherListResponseError
      ? error.message
      : getHttpErrorMessage(error);
  }
}

/** "+923278031234" → "+92 327 8031234"; other formats stay as they are. */
function formatPhone(phone: string | null): string {
  return (phone ?? '').replace(/^(\+92)(\d{3})(\d{7})$/, '$1 $2 $3');
}
