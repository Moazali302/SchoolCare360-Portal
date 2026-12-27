import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatMenuModule } from '@angular/material/menu';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, Subscription, debounceTime, distinctUntilChanged, finalize, map } from 'rxjs';
import {
  MyStudentsSummary,
  PERFORMANCE_STATUS_LABELS,
  PerformanceStatus,
  StudentPerformance,
  StudentPerformanceFilters,
} from '@app/core/models/student-performance.model';
import { StudentPerformanceService } from '@app/core/services/student-performance.service';
import { ToastService } from '@app/core/services/toast.service';
import { classLabel } from '@app/features/admin/schedules/schedule.utils';
import { formatRollNo, initials } from '@app/features/teacher/pages/attendance/teacher-attendance.utils';
import { RowLinkDirective } from '@app/shared/directives/row-link.directive';
import { downloadCsv } from '@app/shared/utlis/csv-export.util';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';

const PAGE_SIZE = 10;
/** Below this the attendance bar turns red. */
const LOW_ATTENDANCE = 85;

/** Students of the logged-in teacher's classes, with attendance, marks and status. */
@Component({
  selector: 'app-teacher-students',
  standalone: true,
  imports: [MatMenuModule, RouterLink, RowLinkDirective],
  templateUrl: './teacher-students.component.html',
  styleUrl: './teacher-students.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeacherStudentsComponent {
  private readonly performanceService = inject(StudentPerformanceService);
  private readonly toaster = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly statusLabels = PERFORMANCE_STATUS_LABELS;
  readonly statuses = Object.keys(PERFORMANCE_STATUS_LABELS) as PerformanceStatus[];
  readonly lowAttendance = LOW_ATTENDANCE;
  readonly classLabel = classLabel;
  readonly formatRollNo = formatRollNo;
  readonly initials = initials;

  readonly summary = signal<MyStudentsSummary | null>(null);
  readonly students = signal<StudentPerformance[]>([]);
  readonly page = signal(1);
  readonly total = signal(0);
  readonly totalPages = signal(0);
  readonly filters = signal<StudentPerformanceFilters>({});
  readonly isLoading = signal(false);
  readonly isExporting = signal(false);
  readonly errorMessage = signal('');

  readonly hasFilters = computed(() => Object.values(this.filters()).some(Boolean));
  readonly firstResult = computed(() => (this.page() - 1) * PAGE_SIZE + 1);
  readonly lastResult = computed(() => Math.min(this.page() * PAGE_SIZE, this.total()));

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
    this.reload();
  }

  onSearch(value: string): void {
    this.searchChanges.next(value);
  }

  setFilter(change: StudentPerformanceFilters): void {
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
      .getMyStudents({ ...this.filters(), page, limit: PAGE_SIZE })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: ({ data }) => {
          this.students.set(data.items);
          this.page.set(data.page);
          this.total.set(data.total);
          this.totalPages.set(data.totalPages);
        },
        error: (error: unknown) =>
          this.errorMessage.set(getHttpErrorMessage(error, 'Unable to load your students.')),
      });
  }

  percentOf(status: PerformanceStatus): string {
    const summary = this.summary();
    if (!summary?.total) return '—';
    return `${Math.round((summary.statuses[status] / summary.total) * 100)}%`;
  }

  countLabel(count: number, noun: string): string {
    return `${count} ${noun}${count === 1 ? '' : noun === 'class' ? 'es' : 's'}`;
  }

  /** Exports every student matching the current filters, not only this page. */
  exportCsv(): void {
    if (this.isExporting()) return;
    this.isExporting.set(true);
    this.performanceService
      .getAllMyStudents(this.filters())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isExporting.set(false)),
      )
      .subscribe({
        next: (students) => {
          downloadCsv(
            'my-students.csv',
            [
              { header: 'Roll No', value: ({ rollNo }) => rollNo },
              { header: 'Student', value: ({ name }) => name },
              { header: 'Class', value: ({ className, section }) => classLabel(className ?? '', section ?? '') },
              { header: 'Attendance %', value: ({ attendancePercent }) => attendancePercent ?? '' },
              { header: 'Average marks %', value: ({ marksPercent }) => marksPercent ?? '' },
              { header: 'Status', value: ({ status }) => PERFORMANCE_STATUS_LABELS[status] },
            ],
            students,
          );
          this.toaster.success(`${this.countLabel(students.length, 'student')} exported.`);
        },
        // The error interceptor already shows the message.
        error: () => undefined,
      });
  }

  /** The cards stay empty when this fails; the list below reports its own error. */
  private loadSummary(): void {
    this.performanceService
      .getMySummary()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: ({ data }) => this.summary.set(data), error: () => undefined });
  }
}
