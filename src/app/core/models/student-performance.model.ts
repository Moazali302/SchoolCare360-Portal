export const STUDENT_REMARK_MAX_LENGTH = 500;

export const PERFORMANCE_STATUS_LABELS = {
  excelling: 'Excelling',
  on_track: 'On track',
  needs_attention: 'Needs attention',
  not_rated: 'Not rated',
} as const;

export type PerformanceStatus = keyof typeof PERFORMANCE_STATUS_LABELS;

/** The worst status over all fee months of a student. */
export const FEE_STATUS_LABELS = {
  paid: 'Paid',
  partial: 'Partial',
  pending: 'Pending',
  overdue: 'Overdue',
  no_fee: 'No fee',
} as const;

export type StudentFeeStatus = keyof typeof FEE_STATUS_LABELS;

export const STUDENT_STATUS_LABELS = {
  Active: 'Active',
  StruckOff: 'Struck off',
  PassOut: 'Pass out',
} as const;

export type StudentRecordStatus = keyof typeof STUDENT_STATUS_LABELS;

export interface StudentPerformance {
  id: string;
  rollNo: string;
  name: string;
  fatherName: string;
  classId: string | null;
  className: string | null;
  section: string | null;
  present: number;
  absent: number;
  leave: number;
  /** Null until the first attendance or submitted result. */
  attendancePercent: number | null;
  marksPercent: number | null;
  status: PerformanceStatus;
}

export interface StudentResult {
  paperId: number;
  examName: string;
  subject: string;
  examDate: string;
  marks: number | null;
  totalMarks: number;
  passMarks: number;
  isAbsent: boolean;
  remark: string | null;
}

export interface StudentRemark {
  id: number;
  teacherId: number;
  teacherName: string;
  remark: string;
  updatedAt: string;
  /** Written by the logged-in teacher. */
  isMine: boolean;
}

export interface StudentPerformanceDetail extends StudentPerformance {
  results: StudentResult[];
  remarks: StudentRemark[];
}

/** A row of the admin's records grid. */
export interface StudentRecord extends StudentPerformance {
  monthlyFee: number;
  feeStatus: StudentFeeStatus;
  studentStatus: StudentRecordStatus;
}

/** Counts active students only. */
export interface StudentRecordsSummary {
  students: number;
  attendancePercent: number | null;
  /** Percentage points against last month; null without data in both months. */
  attendanceChange: number | null;
  feeDefaulters: number;
  needsAttention: number;
  excelling: number;
}

export interface StudentPerformancePage<T = StudentPerformance> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface StudentPerformanceFilters {
  search?: string;
  classId?: string;
  status?: PerformanceStatus;
}

export interface StudentRecordFilters extends StudentPerformanceFilters {
  feeStatus?: StudentFeeStatus;
  isActive?: 'true' | 'false';
}

export interface MyStudentsSummary {
  total: number;
  statuses: Record<PerformanceStatus, number>;
  classes: { classId: string; className: string; section: string; students: number }[];
}
