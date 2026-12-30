import { FeeChargeKind, FeeStatus } from './fee.model';
import { LeaveStatus } from './leave-request.model';
import { ReceivedAnnouncement } from './school-announcement.model';
import { SchoolFeeAccount } from './school-settings.model';

// Dates are "YYYY-MM-DD", months "YYYY-MM" and times "HH:mm".

export interface StudentPeriod {
  subject: string;
  teacherName: string | null;
  startTime: string;
  endTime: string;
}

export interface StudentWeek {
  className: string | null;
  today: string;
  /** Monday to Friday, and Saturday when there are classes. */
  days: { date: string; periods: StudentPeriod[] }[];
}

export interface StudentPaper {
  id: number;
  subject: string;
  examDate: string;
  startTime: string;
  totalMarks: number;
  /** What the school wrote for the paper, usually its syllabus. */
  instructions: string | null;
  /** Null until the school has made the seating plan. */
  roomName: string | null;
  seatNo: number | null;
}

export interface NextPaper extends StudentPaper {
  examName: string;
  daysToGo: number;
}

export interface StudentExam {
  id: number;
  name: string;
  startDate: string;
  endDate: string;
  papers: StudentPaper[];
}

export interface DateSheet {
  /** Running and coming exams, the nearest first. */
  exams: StudentExam[];
  nextPaper: NextPaper | null;
}

export interface ResultSubject {
  paperId: number;
  subject: string;
  /** Null when the student was absent. */
  marks: number | null;
  totalMarks: number;
  isAbsent: boolean;
  isPassed: boolean;
  classAverage: number | null;
  grade: string;
  remark: string | null;
}

export interface ExamResult {
  examId: number;
  examName: string;
  publishedAt: string;
  percent: number;
  classAverage: number;
  grade: { name: string; from: number; to: number };
  marks: number;
  totalMarks: number;
  /** Null until every paper of the class is approved. */
  position: number | null;
  students: number;
  pendingPapers: number;
  subjects: ResultSubject[];
}

export interface StudentResults {
  studentName: string;
  rollNo: string;
  className: string | null;
  schoolName: string;
  /** Every exam with a result, newest first. */
  exams: { id: number; name: string }[];
  result: ExamResult | null;
  remarks: { id: number; teacherName: string; remark: string; updatedAt: string }[];
}

export type AttendanceDayStatus = 'present' | 'absent' | 'leave';

export interface AttendanceDay {
  date: string;
  /** Present when the student was in at least one class of the day. */
  status: AttendanceDayStatus;
  /** Classes missed on a day the student was at school. */
  missedClasses: number;
  remark: string | null;
  /** The request that covers a day off. */
  leave: { status: LeaveStatus; reason: string } | null;
}

export interface AttendanceSummary {
  /** Over all classes; null before the first register. */
  percent: number | null;
  /** This month against last month, in percentage points. */
  change: number | null;
}

export interface StudentAttendanceRecord extends AttendanceSummary {
  today: string;
  /** Every marked school day in the current class, oldest first. */
  days: AttendanceDay[];
}

export interface StudentBill {
  id: string;
  month: string;
  voucherNo: string;
  total: number;
  paid: number;
  status: FeeStatus;
  dueDate: string;
  isPastDue: boolean;
}

export interface StudentBillDetail extends StudentBill {
  /** The monthly fee after the discount. */
  monthlyFee: number;
  /** Earlier months whose open balance is on this bill. */
  carried: { month: string; total: number; paid: number }[];
  charges: {
    id: number;
    kind: FeeChargeKind;
    title: string;
    reason: string | null;
    amount: number;
  }[];
  /** Newest first. */
  payments: { id: string; amount: number; receivedAt: string }[];
}

export interface StudentFees {
  /** The newest bill; null before the first voucher. */
  current: StudentBillDetail | null;
  previous: StudentBill[];
}

export interface StudentVoucher {
  schoolName: string;
  /** Null when fees are paid at the school office. */
  account: SchoolFeeAccount | null;
  studentName: string;
  rollNo: string;
  className: string | null;
  bill: StudentBillDetail;
}

export interface StudentDashboard {
  today: string;
  name: string;
  className: string | null;
  attendance: AttendanceSummary;
  fee: { amount: number; dueDate: string | null; isOverdue: boolean };
  nextPaper: NextPaper | null;
  lastResult: { examName: string; grade: string; percent: number } | null;
  periods: StudentPeriod[];
  announcements: ReceivedAnnouncement[];
}

/** The student and the brothers and sisters on the same family account. */
export interface FamilyMember {
  id: string;
  name: string;
  className: string | null;
  isCurrent: boolean;
  /** Still to be paid. */
  balance: number;
}

export interface StudentProfile {
  name: string;
  fatherName: string;
  rollNo: string;
  studentNo: string;
  className: string | null;
  admissionDate: string;
  loginEmail: string;
  phone: string | null;
  email: string | null;
}

export interface StudentContactPayload {
  phone: string;
  /** Empty removes it. */
  email: string;
}

/** What is still to be paid on a bill. */
export const billBalance = ({ total, paid }: Pick<StudentBill, 'total' | 'paid'>): number =>
  Math.max(Math.round((total - paid) * 100) / 100, 0);
