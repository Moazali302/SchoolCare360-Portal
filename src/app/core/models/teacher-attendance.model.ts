import { GeoPoint } from './geo.model';
import { Page } from './page.model';
import { LeaveType } from './leave-request.model';
import { CampusLocation } from './school-settings.model';

export const CHECK_IN_REASON_MAX_LENGTH = 300;

export const TEACHER_DAY_LABELS = {
  on_time: 'On time',
  late: 'Late',
  flagged: 'Flagged',
  absent: 'Absent',
  on_leave: 'On leave',
  not_marked: 'Not marked',
} as const;

export type TeacherDayStatus = keyof typeof TEACHER_DAY_LABELS;
export type CheckInLocation = 'inside' | 'outside' | 'none';
export type CheckInDecision = 'accepted' | 'rejected';

export interface CheckIn extends GeoPoint {
  id: number;
  /** "HH:mm" on the school's clock. */
  markedAt: string;
  /** All distances are in metres. */
  accuracy: number;
  distance: number;
  radius: number;
  lateMinutes: number;
  reason: string | null;
  /** Null until the admin has decided on a check-in outside the campus. */
  review: CheckInDecision | null;
}

export interface TeacherDay {
  teacherId: number;
  name: string;
  subject: string | null;
  status: TeacherDayStatus;
  location: CheckInLocation;
  leaveType: LeaveType | null;
  checkIn: CheckIn | null;
}

export interface TeacherDaySummary {
  teachers: number;
  present: number;
  inside: number;
  flagged: number;
  notMarked: number;
}

export interface TeacherDayPage extends Page<TeacherDay> {
  summary: TeacherDaySummary;
  campus: CampusLocation;
}

export interface TeacherDayFilters {
  date: string;
  search?: string;
  location?: CheckInLocation | '';
}

export interface TeacherMonthTotals {
  /** Late days included. */
  present: number;
  late: number;
  absent: number;
  onLeave: number;
  outside: number;
  /** Null before the first school day of the month. */
  attendancePercent: number | null;
}

export interface TeacherMonthReport extends TeacherMonthTotals {
  teacherId: number;
  name: string;
  subject: string | null;
}

export interface MyAttendanceDay {
  /** "YYYY-MM-DD" */
  date: string;
  status: TeacherDayStatus;
  checkIn: CheckIn | null;
}

/** The logged-in teacher's day and month. */
export interface MyAttendance extends MyAttendanceDay {
  campus: CampusLocation;
  month: TeacherMonthTotals;
  /** School days of this month, newest first. */
  days: MyAttendanceDay[];
}

export interface CheckInPayload extends GeoPoint {
  accuracy: number;
  reason?: string;
}
