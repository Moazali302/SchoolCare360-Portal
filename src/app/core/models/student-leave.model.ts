import { LeaveStatus } from './leave-request.model';

export interface StudentLeave {
  id: number;
  studentName: string;
  rollNo: string;
  /** "8-A" */
  className: string | null;
  /** "YYYY-MM-DD"; the to date is the last day of the leave. */
  fromDate: string;
  toDate: string;
  days: number;
  reason: string;
  status: LeaveStatus;
  /** What the school answered. */
  remark: string | null;
  createdAt: string;
  decidedAt: string | null;
}

export interface CreateStudentLeavePayload {
  fromDate: string;
  toDate: string;
  reason: string;
}

export interface StudentLeaveFilters {
  status?: LeaveStatus;
  /** Name or roll number. */
  search?: string;
}
