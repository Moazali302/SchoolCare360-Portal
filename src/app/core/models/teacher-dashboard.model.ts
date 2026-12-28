import { ReceivedAnnouncement } from './school-announcement.model';

export interface TeacherPeriod {
  classId: string;
  className: string;
  subject: string;
  /** 24h "HH:mm" */
  startTime: string;
  endTime: string;
  /** Null for a class that has left the teacher's timetable. */
  students: number | null;
  isRegisterSubmitted: boolean;
}

export interface TeacherDashboardClass {
  id: string;
  name: string;
  students: number;
  /** This month; null until a register has been submitted. */
  attendancePercent: number | null;
}

export interface PendingResult {
  paperId: number;
  examName: string;
  className: string;
  subject: string;
  /** "YYYY-MM-DD" */
  dueDate: string;
  /** The admin sent it back to be fixed. */
  isReturned: boolean;
}

export interface TeacherDashboard {
  /** The school's calendar date, "YYYY-MM-DD". */
  date: string;
  /** Today's periods in order. */
  periods: TeacherPeriod[];
  classes: TeacherDashboardClass[];
  /** The most urgent ones; `total` counts them all. */
  results: { total: number; items: PendingResult[] };
  /** This calendar year. */
  leaves: { approvedDays: number; pendingRequests: number };
  announcements: ReceivedAnnouncement[];
}
