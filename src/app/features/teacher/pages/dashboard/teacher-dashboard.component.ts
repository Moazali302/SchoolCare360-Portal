import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DOCUMENT, DatePipe, TitleCasePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  EMPTY,
  Subject,
  catchError,
  filter,
  fromEvent,
  interval,
  map,
  merge,
  startWith,
  switchMap,
  timer,
} from 'rxjs';
import { MyAttendance } from '@app/core/models/teacher-attendance.model';
import { TeacherDashboard } from '@app/core/models/teacher-dashboard.model';
import { CurrentPlanService } from '@app/core/services/current-plan.service';
import { TeacherAttendanceService } from '@app/core/services/teacher-attendance.service';
import { TeacherDashboardService } from '@app/core/services/teacher-dashboard.service';
import { formatTime } from '@app/features/admin/schedules/schedule.utils';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import { dayStatusLabel, locationOf } from '@app/shared/utlis/staff-attendance.util';
import { buildStats, buildTasks, toPeriodViews } from './teacher-dashboard.utils';

/** Below this class attendance % the bar turns red (needs follow-up). */
const LOW_ATTENDANCE_PERCENT = 85;
const CLOCK_TICK_MS = 60_000;
const REFRESH_MS = 60_000;

@Component({
  selector: 'app-teacher-dashboard',
  standalone: true,
  imports: [DatePipe, TitleCasePipe, RouterLink],
  templateUrl: './teacher-dashboard.component.html',
  styleUrl: './teacher-dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeacherDashboardComponent {
  private readonly attendanceService = inject(TeacherAttendanceService);
  private readonly dashboardService = inject(TeacherDashboardService);
  private readonly plan = inject(CurrentPlanService);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly retries = new Subject<void>();

  readonly lowAttendancePercent = LOW_ATTENDANCE_PERCENT;
  readonly formatTime = formatTime;
  readonly dayStatusLabel = dayStatusLabel;
  readonly locationOf = locationOf;

  readonly hasCheckIn = this.plan.isOpen('teacher_check_in');
  /** Null until loaded. */
  readonly attendance = signal<MyAttendance | null>(null);
  readonly hasAttendanceError = signal(false);
  /** Null until loaded. */
  readonly dashboard = signal<TeacherDashboard | null>(null);
  readonly errorMessage = signal('');

  /** Re-evaluates period status every minute so "Now · x min left" stays current. */
  readonly now = toSignal(timer(0, CLOCK_TICK_MS).pipe(map(() => new Date())), {
    initialValue: new Date(),
  });

  readonly periods = computed(() => toPeriodViews(this.dashboard()?.periods ?? [], this.now()));
  readonly timetableSummary = computed(() => {
    const periods = this.periods();
    const classes = new Set(periods.map(({ classId }) => classId)).size;
    return `${periods.length} period${periods.length === 1 ? '' : 's'} · ${classes} class${classes === 1 ? '' : 'es'}`;
  });
  readonly stats = computed(() => {
    const dashboard = this.dashboard();
    if (!dashboard) return [];
    const stats = buildStats(dashboard);
    return this.plan.isOpen('leaves') ? stats : stats.filter(({ id }) => id !== 'leaves');
  });
  readonly tasks = computed(() => {
    const dashboard = this.dashboard();
    return dashboard ? buildTasks(dashboard, this.periods()) : [];
  });

  constructor() {
    if (this.hasCheckIn) this.loadAttendance();

    const backgroundRefreshes = merge(
      interval(REFRESH_MS),
      fromEvent(this.document, 'visibilitychange'),
    ).pipe(
      // Without data the user is looking at the error and retries by hand.
      filter(() => this.document.visibilityState === 'visible' && !!this.dashboard()),
      map(() => true),
    );
    merge(this.retries.pipe(map(() => false)), backgroundRefreshes)
      .pipe(
        startWith(false),
        switchMap((isSilent) => this.fetch(isSilent)),
        takeUntilDestroyed(),
      )
      .subscribe(({ data }) => this.dashboard.set(data));
  }

  retry(): void {
    this.retries.next();
  }

  loadAttendance(): void {
    this.hasAttendanceError.set(false);
    this.attendanceService
      .getMine()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => this.attendance.set(data),
        error: () => this.hasAttendanceError.set(true),
      });
  }

  /** A failed background refresh keeps the last figures. */
  private fetch(isSilent: boolean) {
    if (!isSilent) this.errorMessage.set('');
    return this.dashboardService.getDashboard(isSilent).pipe(
      catchError((error: unknown) => {
        if (!isSilent) {
          this.errorMessage.set(getHttpErrorMessage(error, 'Unable to load the dashboard.'));
        }
        return EMPTY;
      }),
    );
  }
}
