export const STUDENT_REMARK_MAX_LENGTH = 500;

export const PERFORMANCE_STATUS_LABELS = {
  excelling: 'Excelling',
  on_track: 'On track',
  needs_attention: 'Needs attention',
  not_rated: 'Not rated',
} as const;

export type PerformanceStatus = keyof typeof PERFORMANCE_STATUS_LABELS;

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

export interface StudentPerformancePage {
  items: StudentPerformance[];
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

export interface MyStudentsSummary {
  total: number;
  statuses: Record<PerformanceStatus, number>;
  classes: { classId: string; className: string; section: string; students: number }[];
}
