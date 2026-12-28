import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal } from '@angular/core';
import { StudentPortalService } from '@app/core/services/student-portal.service';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { classTitle } from '@app/shared/utlis/class-title.util';
import { formatDayRange } from '@app/shared/utlis/date.util';
import { loadable } from '@app/shared/utlis/loadable.util';
import { buildTimetable, countSubjects } from './timetable.util';

/** The classes of this week. */
@Component({
  selector: 'app-student-schedule',
  imports: [DatePipe, LoadStateComponent],
  templateUrl: './student-schedule.html',
  styleUrl: './student-schedule.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudentScheduleComponent {
  private readonly portal = inject(StudentPortalService);

  readonly week = loadable(() => this.portal.getSchedule(), 'Unable to load your schedule.');
  readonly days = computed(() => this.week.data()?.days ?? []);
  readonly rows = computed(() => buildTimetable(this.days()));
  readonly subjects = computed(() => countSubjects(this.days()));
  readonly subtitle = computed(() => {
    const week = this.week.data();
    if (!week?.className || !week.days.length) return '';
    const range = formatDayRange(week.days[0].date, week.days[week.days.length - 1].date);
    return `${classTitle(week.className)}, ${range}`;
  });
  /** A phone shows one day at a time, today first. */
  readonly selectedDay = linkedSignal(() =>
    Math.max(
      this.days().findIndex(({ date }) => date === this.week.data()?.today),
      0,
    ),
  );
}
