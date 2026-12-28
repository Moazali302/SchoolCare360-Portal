import { DatePipe, formatDate } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { LEAVE_STATUS_LABELS } from '@app/core/models/leave-request.model';
import { AttendanceDay, AttendanceDayStatus } from '@app/core/models/student-portal.model';
import { StudentLeavesService } from '@app/core/services/student-leaves.service';
import { StudentPortalService } from '@app/core/services/student-portal.service';
import { BadgeComponent } from '@app/shared/components/badge/badge';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { PaginationComponent } from '@app/shared/components/pagination/pagination';
import { formatDayRange } from '@app/shared/utlis/date.util';
import { loadable } from '@app/shared/utlis/loadable.util';
import { addMonths, currentMonth } from '@app/shared/utlis/month.util';
import { formatLeaveDates, formatLeaveDays } from '@app/shared/utlis/staff-attendance.util';
import { LEAVE_STATUS_TONES } from '@app/shared/utlis/status-tone.util';
import { StatTileComponent } from '../../components/stat-tile/stat-tile';
import { attendanceStat, buildCalendar } from './attendance.util';
import { LeaveFormComponent } from './leave-form';

const REQUESTS_PER_PAGE = 5;

const DAY_LABELS: Record<AttendanceDayStatus, string> = {
  present: 'Present',
  absent: 'Absent',
  leave: 'Leave',
};

/** Attendance of the session and the student's leave requests. */
@Component({
  selector: 'app-student-attendance',
  imports: [
    DatePipe,
    BadgeComponent,
    LeaveFormComponent,
    LoadStateComponent,
    PaginationComponent,
    StatTileComponent,
  ],
  templateUrl: './student-attendance.html',
  styleUrl: './student-attendance.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudentAttendanceComponent {
  private readonly portal = inject(StudentPortalService);
  private readonly leaves = inject(StudentLeavesService);

  readonly record = loadable(() => this.portal.getAttendance(), 'Unable to load your attendance.');
  readonly requestPage = signal(1);
  readonly requests = loadable(
    () => this.leaves.getMine({ page: this.requestPage(), limit: REQUESTS_PER_PAGE }),
    'Unable to load your leave requests.',
  );

  readonly days = computed(() => this.record.data()?.days ?? []);
  readonly presentDays = computed(() => this.days().filter(isPresent).length);
  readonly missedClasses = computed(() =>
    this.days().reduce((total, { missedClasses }) => total + missedClasses, 0),
  );
  /** Newest first. */
  readonly daysOff = computed(() =>
    this.days()
      .filter((day) => !isPresent(day))
      .reverse(),
  );
  readonly withoutNote = computed(() => this.daysOff().filter((day) => !this.hasNote(day)).length);
  readonly absenceNote = computed(() => {
    if (this.withoutNote()) return `${this.withoutNote()} without a leave note`;
    return this.daysOff().length ? 'All explained' : 'None so far';
  });
  readonly subtitle = computed(() => {
    const [first] = this.days();
    return first ? `${formatDate(first.date, 'MMMM d', 'en-US')} to today` : '';
  });

  readonly month = signal(currentMonth());
  readonly firstMonth = computed(() => this.days()[0]?.date.slice(0, 7) ?? currentMonth());
  readonly weeks = computed(() => buildCalendar(this.month(), this.days()));
  readonly monthDays = computed(() =>
    this.days().filter(({ date }) => date.startsWith(this.month())),
  );
  readonly monthPresent = computed(() => this.monthDays().filter(isPresent).length);

  protected readonly weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  protected readonly lastMonth = currentMonth();
  protected readonly dayLabels = DAY_LABELS;
  protected readonly leaveLabels = LEAVE_STATUS_LABELS;
  protected readonly leaveTones = LEAVE_STATUS_TONES;
  protected readonly attendanceStat = attendanceStat;
  protected readonly formatDayRange = formatDayRange;
  protected readonly formatLeaveDates = formatLeaveDates;
  protected readonly formatLeaveDays = formatLeaveDays;

  changeMonth(months: number): void {
    this.month.update((month) => addMonths(month, months));
  }

  /** The new request is on the first page and may explain a day off. */
  onLeaveSent(): void {
    this.record.load();
    if (this.requestPage() === 1) this.requests.load();
    else this.requestPage.set(1);
  }

  /** A teacher can also mark a leave without a request. */
  hasNote({ status, leave }: AttendanceDay): boolean {
    return status === 'leave' || (!!leave && leave.status !== 'rejected');
  }
}

const isPresent = ({ status }: AttendanceDay): boolean => status === 'present';
