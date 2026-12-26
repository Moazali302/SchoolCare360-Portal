export const LEAVE_REASON_MAX_LENGTH = 500;
export const LEAVE_REMARK_MAX_LENGTH = 300;
export const LEAVE_MAX_BACKDATE_DAYS = 30;

export const LEAVE_TYPE_LABELS = {
  sick: 'Sick leave',
  casual: 'Casual leave',
  other: 'Other leave',
} as const;

export const LEAVE_STATUS_LABELS = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
} as const;

export type LeaveType = keyof typeof LEAVE_TYPE_LABELS;
export type LeaveStatus = keyof typeof LEAVE_STATUS_LABELS;

export interface LeaveRequest {
  id: number;
  teacherId: number;
  teacherName: string;
  subject: string | null;
  type: LeaveType;
  /** "YYYY-MM-DD"; the to date is the last day of the leave. */
  fromDate: string;
  toDate: string;
  days: number;
  reason: string;
  status: LeaveStatus;
  adminRemark: string | null;
  createdAt: string;
  decidedAt: string | null;
}

export interface LeaveSummary {
  pending: number;
  approvedThisMonth: number;
  rejectedThisMonth: number;
  onLeaveToday: number;
}

export interface LeaveFilters {
  status?: LeaveStatus;
  search?: string;
}

export interface CreateLeavePayload {
  type: LeaveType;
  fromDate: string;
  toDate: string;
  reason: string;
}
