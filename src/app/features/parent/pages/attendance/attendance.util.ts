import { AttendanceDay, AttendanceSummary } from '@app/core/models/student-portal.model';

export interface CalendarDay {
  date: string;
  /** Undefined when no register was marked. */
  record: AttendanceDay | undefined;
}

/** The attendance tile of the dashboard and the attendance page. */
export function attendanceStat({ percent, change }: AttendanceSummary): {
  value: string;
  note: string;
  tone: 'neutral' | 'success' | 'danger';
} {
  if (percent === null) return { value: '—', note: 'Not marked yet', tone: 'neutral' };
  const value = `${percent}%`;
  if (change === null) return { value, note: 'Of all classes', tone: 'neutral' };
  if (!change) return { value, note: 'Same as last month', tone: 'neutral' };
  return {
    value,
    note: `${change > 0 ? '+' : ''}${change}% from last month`,
    tone: change > 0 ? 'success' : 'danger',
  };
}

/**
 * The weeks of a month, Monday first, with null outside the month.
 * Saturday and Sunday are only there when a register was marked on one.
 */
export function buildCalendar(month: string, records: AttendanceDay[]): (CalendarDay | null)[][] {
  const byDate = new Map(records.map((record) => [record.date, record]));
  const [year, monthNo] = month.split('-').map(Number);
  const dates = Array.from(
    { length: new Date(year, monthNo, 0).getDate() },
    (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`,
  );
  const lastWeekday = Math.max(
    4,
    ...dates.filter((date) => byDate.has(date)).map((date) => weekdayOf(date)),
  );

  const weeks: (CalendarDay | null)[][] = [];
  for (const date of dates) {
    const weekday = weekdayOf(date);
    if (weekday > lastWeekday) continue;
    if (!weeks.length || !weekday) weeks.push(Array(lastWeekday + 1).fill(null));
    weeks[weeks.length - 1][weekday] = { date, record: byDate.get(date) };
  }
  return weeks;
}

/** Monday 0 to Sunday 6. */
function weekdayOf(date: string): number {
  return (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
}
