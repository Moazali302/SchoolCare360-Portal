import {
  PendingResult,
  TeacherDashboard,
  TeacherPeriod,
} from '@app/core/models/teacher-dashboard.model';
import { formatTime, toMinutes } from '@app/features/admin/schedules/schedule.utils';

export type BadgeTone = 'danger' | 'warning' | 'info';

export interface PeriodView extends TeacherPeriod {
  status: 'done' | 'now' | 'upcoming';
  statusLabel: string;
}

export interface DashboardStat {
  id: 'classes' | 'students' | 'results' | 'leaves';
  label: string;
  value: number;
  caption: string;
  tone: 'indigo' | 'teal' | 'amber' | 'green';
  captionTone: 'muted' | 'danger';
  route: string;
}

export interface PendingTask {
  id: string;
  title: string;
  meta: string;
  badge: string;
  badgeTone: BadgeTone;
  route: string;
  queryParams?: { classId: string };
}

const DAY_MS = 86_400_000;
/** From this many days before the due date a result is marked as urgent. */
const DUE_SOON_DAYS = 3;
const MAX_CLASS_NAMES = 3;

export function toPeriodViews(periods: TeacherPeriod[], now: Date): PeriodView[] {
  const minutesNow = now.getHours() * 60 + now.getMinutes();
  return periods.map((period) => {
    const end = toMinutes(period.endTime);
    if (minutesNow >= end) return { ...period, status: 'done', statusLabel: 'Done' };
    if (minutesNow >= toMinutes(period.startTime)) {
      return { ...period, status: 'now', statusLabel: `Now · ${end - minutesNow} min left` };
    }
    return { ...period, status: 'upcoming', statusLabel: 'Upcoming' };
  });
}

export function buildStats({ date, classes, results, leaves }: TeacherDashboard): DashboardStat[] {
  const names = classes.map(({ name }) => name);
  const more = names.length - MAX_CLASS_NAMES;
  const nextDue = results.items[0];
  return [
    {
      id: 'classes',
      label: 'My Classes',
      value: classes.length,
      caption: names.length
        ? names.slice(0, MAX_CLASS_NAMES).join(' · ') + (more > 0 ? ` +${more} more` : '')
        : 'No class on your timetable',
      tone: 'indigo',
      captionTone: 'muted',
      route: '/teacher/classes',
    },
    {
      id: 'students',
      label: 'Students',
      value: classes.reduce((sum, { students }) => sum + students, 0),
      caption: 'Across all your classes',
      tone: 'teal',
      captionTone: 'muted',
      route: '/teacher/students',
    },
    {
      id: 'results',
      label: 'Results to Submit',
      value: results.total,
      caption: nextDue
        ? `${nextDue.dueDate < date ? 'Overdue since' : 'Next due'} ${formatDay(nextDue.dueDate)}`
        : 'Nothing pending',
      tone: 'amber',
      captionTone:
        nextDue && daysUntil(nextDue.dueDate, date) <= DUE_SOON_DAYS ? 'danger' : 'muted',
      route: '/teacher/exams',
    },
    {
      id: 'leaves',
      label: 'Approved Leave Days',
      value: leaves.approvedDays,
      caption: leaves.pendingRequests
        ? `${leaves.pendingRequests} request${leaves.pendingRequests === 1 ? '' : 's'} waiting`
        : 'This year',
      tone: 'green',
      captionTone: 'muted',
      route: '/teacher/leaves',
    },
  ];
}

/** Registers of periods that have started, then results by due date. */
export function buildTasks(
  { date, results }: TeacherDashboard,
  periods: PeriodView[],
): PendingTask[] {
  const registers = periods
    .filter(({ status, isRegisterSubmitted }) => status !== 'upcoming' && !isRegisterSubmitted)
    .map((period): PendingTask => ({
      id: `register-${period.classId}-${period.startTime}`,
      title: `Mark register · ${period.className}`,
      meta: `${period.subject} · ${formatTime(period.startTime)}`,
      badge: 'Today',
      badgeTone: 'info',
      route: '/teacher/attendance',
      queryParams: { classId: period.classId },
    }));
  return [...registers, ...results.items.map((result) => toResultTask(result, date))];
}

function toResultTask(result: PendingResult, today: string): PendingTask {
  const days = daysUntil(result.dueDate, today);
  return {
    id: `result-${result.paperId}`,
    title: `${result.isReturned ? 'Fix' : 'Submit'} ${result.examName} results · ${result.className}`,
    meta: result.isReturned ? `${result.subject} · Sent back by admin` : result.subject,
    badge:
      days < 0 ? 'Overdue' : days === 0 ? 'Due today' : days === 1 ? 'Tomorrow' : `${days} days`,
    badgeTone: days <= 0 ? 'danger' : days <= DUE_SOON_DAYS ? 'warning' : 'info',
    route: `/teacher/exams/${result.paperId}`,
  };
}

/** Both are "YYYY-MM-DD", which Date reads as UTC, so days are always 24 hours. */
const daysUntil = (day: string, today: string): number =>
  (Date.parse(day) - Date.parse(today)) / DAY_MS;

const formatDay = (day: string): string =>
  new Date(day).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
