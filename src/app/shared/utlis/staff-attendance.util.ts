import { formatDate } from '@angular/common';
import { LeaveRequest } from '@app/core/models/leave-request.model';
import {
  CheckIn,
  CheckInLocation,
  TEACHER_DAY_LABELS,
  TeacherDayStatus,
} from '@app/core/models/teacher-attendance.model';
import { formatDistance } from './geo.util';

/** 24 → "24 min", 65 → "1 h 5 min" */
export function formatMinutes(total: number): string {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return [hours && `${hours} h`, (minutes || !hours) && `${minutes} min`].filter(Boolean).join(' ');
}

/** "Late · 24 min" */
export function dayStatusLabel(status: TeacherDayStatus, checkIn: CheckIn | null): string {
  const label = TEACHER_DAY_LABELS[status];
  return status === 'late' && checkIn ? `${label} · ${formatMinutes(checkIn.lateMinutes)}` : label;
}

export function locationOf(checkIn: CheckIn | null): CheckInLocation {
  if (!checkIn) return 'none';
  return checkIn.distance <= checkIn.radius ? 'inside' : 'outside';
}

/** "Inside · 38 m" */
export function locationLabel(checkIn: CheckIn | null): string {
  if (!checkIn) return 'No location';
  const side = locationOf(checkIn) === 'inside' ? 'Inside' : 'Outside';
  return `${side} · ${formatDistance(checkIn.distance)}`;
}

/** "27 – 28 Nov 2026", "30 Nov – 2 Dec 2026" or "24 Nov 2026" */
export function formatLeaveDates({ fromDate, toDate }: Pick<LeaveRequest, 'fromDate' | 'toDate'>): string {
  const to = formatDate(toDate, 'd MMM y', 'en-US');
  if (fromDate === toDate) return to;
  const sameYear = fromDate.slice(0, 4) === toDate.slice(0, 4);
  const sameMonth = fromDate.slice(0, 7) === toDate.slice(0, 7);
  const from = formatDate(fromDate, sameMonth ? 'd' : sameYear ? 'd MMM' : 'd MMM y', 'en-US');
  return `${from} – ${to}`;
}

export function formatLeaveDays(days: number): string {
  return `${days} ${days === 1 ? 'day' : 'days'}`;
}
