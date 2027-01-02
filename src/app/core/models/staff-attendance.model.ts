import { LeaveType } from './leave-request.model';

export const STAFF_DAY_LABELS = {
  present: 'Present',
  absent: 'Absent',
  late: 'Late',
  half_day: 'Half day',
  leave: 'Leave',
} as const;

export type StaffDayStatus = keyof typeof STAFF_DAY_LABELS;
export type LeaveDays = Record<LeaveType, number>;

export interface StaffDayRow {
  staffId: number;
  name: string;
  designation: string;
  status: StaffDayStatus;
  /** Only for a leave. */
  leaveType: LeaveType | null;
  /** In the calendar year of the day. */
  leaveUsed: LeaveDays;
}

/** One day of everyone who does not check in on their own. */
export interface StaffDay {
  date: string;
  isSchoolDay: boolean;
  /** The payroll of the month is approved, so nothing can be changed. */
  isApproved: boolean;
  /** Paid days in a calendar year. */
  paidLeave: LeaveDays;
  staff: StaffDayRow[];
}

/** The days of a month someone was not simply present, oldest first. */
export interface StaffMonth {
  month: string;
  paidLeave: LeaveDays;
  leaveUsed: LeaveDays;
  marks: { date: string; status: StaffDayStatus; type: LeaveType | null }[];
}

export interface MarkStaffPayload {
  staffId: number;
  fromDate: string;
  /** Included. */
  toDate: string;
  status: StaffDayStatus;
  leaveType?: LeaveType;
}
