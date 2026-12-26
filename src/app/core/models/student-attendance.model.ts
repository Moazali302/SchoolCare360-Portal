export type AttendanceStatus = 'present' | 'absent' | 'leave';

export const ATTENDANCE_STATUSES: { value: AttendanceStatus; label: string }[] = [
  { value: 'present', label: 'Present' },
  { value: 'absent', label: 'Absent' },
  { value: 'leave', label: 'Leave' },
];

export const ATTENDANCE_REMARK_MAX_LENGTH = 200;

/** One class period of a day. Register fields stay null until the teacher submits it. */
export interface AttendanceRegister {
  registerId: string | null;
  classId: string;
  className: string;
  section: string;
  subject: string;
  teacherId: number;
  teacherName: string;
  startTime: string;
  endTime: string;
  submittedAt: string | null;
  updatedAt: string | null;
  present: number | null;
  absent: number | null;
  leave: number | null;
}

export interface AttendanceStudent {
  studentId: string;
  rollNo: string;
  name: string;
  status: AttendanceStatus | null;
  remark: string | null;
}

export interface AttendanceRegisterList {
  date: string;
  items: AttendanceRegister[];
}

export interface AttendanceRegisterDetail extends AttendanceRegister {
  date: string;
  students: AttendanceStudent[];
}

export interface SubmittedRegister extends AttendanceRegister {
  date: string;
}

export interface SubmittedRegisterPage {
  items: SubmittedRegister[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/** A register is identified by class + date + period start time. */
export interface AttendanceRegisterKey {
  classId: string;
  date: string;
  startTime: string;
}

export interface SubmitAttendancePayload extends AttendanceRegisterKey {
  entries: { studentId: string; status: AttendanceStatus; remark?: string }[];
}

/** Every student must already have a status. */
export function toAttendanceEntries(
  students: readonly AttendanceStudent[],
): SubmitAttendancePayload['entries'] {
  return students.map(({ studentId, status, remark }) => ({
    studentId,
    status: status as AttendanceStatus,
    ...(remark?.trim() ? { remark: remark.trim() } : {}),
  }));
}
