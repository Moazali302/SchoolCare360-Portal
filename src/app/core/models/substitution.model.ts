import { LeaveType } from './leave-request.model';

export type AbsenceReason = 'on_leave' | 'absent' | 'not_marked';

export const ABSENCE_REASON_LABELS: Record<AbsenceReason, string> = {
  on_leave: 'On leave',
  absent: 'Absent',
  not_marked: 'Attendance not marked',
};

export interface UncoveredPeriod {
  classId: string;
  className: string;
  subject: string;
  startTime: string;
  endTime: string;
  /** The substitute can no longer be changed. */
  isRegisterSubmitted: boolean;
  substitute: {
    substitutionId: number;
    teacherId: number;
    name: string;
    isAutomatic: boolean;
  } | null;
}

export interface AbsentTeacher {
  teacherId: number;
  name: string;
  subject: string | null;
  reason: AbsenceReason;
  leaveType: LeaveType | null;
  periods: UncoveredPeriod[];
}

export interface SubstitutionDay {
  date: string;
  teachers: AbsentTeacher[];
  totals: { periods: number; covered: number };
}

export interface FreeTeacher {
  id: number;
  name: string;
  teachesSubject: boolean;
  periodsToday: number;
}

export interface SubstitutionPeriodKey {
  date: string;
  classId: string;
  startTime: string;
}

/** A class the signed-in teacher takes for a colleague. */
export interface MySubstitution {
  id: number;
  date: string;
  className: string;
  subject: string;
  startTime: string;
  endTime: string;
  absentTeacherName: string;
}
