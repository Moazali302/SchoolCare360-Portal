import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, Subscription, debounceTime, distinctUntilChanged, finalize, map } from 'rxjs';
import {
  CheckInDecision,
  CheckInLocation,
  TeacherDay,
  TeacherDayPage,
  TeacherMonthReport,
} from '@app/core/models/teacher-attendance.model';
import { TeacherAttendanceService } from '@app/core/services/teacher-attendance.service';
import { ToastService } from '@app/core/services/toast.service';
import { formatTime } from '@app/features/admin/schedules/schedule.utils';
import { initials } from '@app/features/teacher/pages/attendance/teacher-attendance.utils';
import { CampusMapComponent } from '@app/shared/components/campus-map/campus-map';
import { downloadCsv } from '@app/shared/utlis/csv-export.util';
import { formatDistance, toGeoPoint } from '@app/shared/utlis/geo.util';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import { dayStatusLabel, locationLabel } from '@app/shared/utlis/staff-attendance.util';

const PAGE_SIZE = 10;

/** One day of every teacher: where they checked in, and what the admin decided. */
@Component({
  selector: 'app-admin-teacher-attendance',
  standalone: true,
  imports: [DecimalPipe, CampusMapComponent],
  templateUrl: './teacher-attendance.html',
  styleUrl: './teacher-attendance.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminTeacherAttendanceComponent {
  private readonly attendanceService = inject(TeacherAttendanceService);
  private readonly toaster = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  /** "YYYY-MM-DD" */
  readonly date = input.required<string>();

  readonly initials = initials;
  readonly formatTime = formatTime;
  readonly formatDistance = formatDistance;
  readonly dayStatusLabel = dayStatusLabel;
  readonly locationLabel = locationLabel;

  /** Null until the first page has loaded. */
  readonly day = signal<TeacherDayPage | null>(null);
  readonly location = signal<CheckInLocation | ''>('');
  readonly isLoading = signal(false);
  readonly isDeciding = signal(false);
  readonly isExporting = signal(false);
  readonly errorMessage = signal('');
  private readonly selectedId = signal<number | null>(null);

  readonly campusPoint = computed(() => {
    const campus = this.day()?.campus;
    return campus ? toGeoPoint(campus) : null;
  });
  readonly presentPercent = computed(() => {
    const summary = this.day()?.summary;
    return summary?.teachers ? Math.round((summary.present * 100) / summary.teachers) : 0;
  });
  /** The chosen teacher, otherwise the first one that needs a decision. */
  readonly selected = computed<TeacherDay | null>(() => {
    const checkedIn = (this.day()?.items ?? []).filter(({ checkIn }) => checkIn);
    return (
      checkedIn.find(({ teacherId }) => teacherId === this.selectedId()) ??
      checkedIn.find(({ status }) => status === 'flagged') ??
      checkedIn[0] ??
      null
    );
  });

  private readonly searchChanges = new Subject<string>();
  private search = '';
  private request?: Subscription;

  constructor() {
    this.searchChanges
      .pipe(
        debounceTime(300),
        map((value) => value.trim()),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((search) => {
        this.search = search;
        this.loadPage(1);
      });
    effect(() => {
      this.date();
      untracked(() => {
        this.selectedId.set(null);
        this.loadPage(1);
      });
    });
  }

  onSearch(value: string): void {
    this.searchChanges.next(value);
  }

  setLocation(location: string): void {
    this.location.set(location as CheckInLocation | '');
    this.loadPage(1);
  }

  select({ teacherId, checkIn }: TeacherDay): void {
    if (checkIn) this.selectedId.set(teacherId);
  }

  loadPage(page: number): void {
    this.request?.unsubscribe();
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.request = this.attendanceService
      .getDay({
        date: this.date(),
        search: this.search,
        location: this.location(),
        page,
        limit: PAGE_SIZE,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: ({ data }) => this.day.set(data),
        error: (error: unknown) => {
          this.day.set(null);
          this.errorMessage.set(getHttpErrorMessage(error, 'Unable to load teacher attendance.'));
        },
      });
  }

  decide({ teacherId, name, checkIn }: TeacherDay, decision: CheckInDecision): void {
    if (!checkIn || this.isDeciding()) return;
    this.selectedId.set(teacherId);
    this.isDeciding.set(true);

    this.attendanceService
      .review(checkIn.id, decision)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isDeciding.set(false)),
      )
      .subscribe({
        next: () => {
          this.toaster.success(`${name} marked as ${decision === 'accepted' ? 'present' : 'absent'}.`);
          this.loadPage(this.day()?.page ?? 1);
        },
        // The error interceptor already shows the message.
        error: () => undefined,
      });
  }

  /** The whole month of the selected date. */
  exportMonth(): void {
    if (this.isExporting()) return;
    this.isExporting.set(true);
    const month = this.date().slice(0, 7);

    this.attendanceService
      .getMonthlyReport(month)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isExporting.set(false)),
      )
      .subscribe({
        next: ({ data }) => {
          if (!data.length) {
            this.toaster.info('There are no teachers to export.');
            return;
          }
          downloadCsv<TeacherMonthReport>(
            `teacher-attendance-${month}.csv`,
            [
              { header: 'Teacher', value: ({ name }) => name },
              { header: 'Subject', value: ({ subject }) => subject ?? '' },
              { header: 'Present', value: ({ present }) => present },
              { header: 'Late', value: ({ late }) => late },
              { header: 'Absent', value: ({ absent }) => absent },
              { header: 'On leave', value: ({ onLeave }) => onLeave },
              { header: 'Outside campus', value: ({ outside }) => outside },
              { header: 'Attendance %', value: ({ attendancePercent }) => attendancePercent ?? '' },
            ],
            data,
          );
          this.toaster.success('Monthly report downloaded.');
        },
        error: () => undefined,
      });
  }
}
