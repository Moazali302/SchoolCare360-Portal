import { ComplaintStatus } from './Complaint.model';
import { SchoolAnnouncementRecipient } from './school-announcement.model';

export interface DashboardMonthCount {
  /** "YYYY-MM" */
  month: string;
  count: number;
}

export interface DashboardFeeMonth {
  /** "YYYY-MM" */
  month: string;
  collected: number;
  /** Everything not paid yet, overdue fees included. */
  pending: number;
  overdue: number;
}

export interface DashboardComplaint {
  id: string;
  complaintNo: number;
  title: string;
  status: ComplaintStatus;
  createdAt: string;
  senderRole: string | null;
  className: string | null;
}

export interface DashboardAnnouncement {
  id: string;
  title: string;
  target: SchoolAnnouncementRecipient;
  status: 'PUBLISHED' | 'SCHEDULED';
  /** When it was published, or will be if it is scheduled. */
  date: string;
}

export interface AdminDashboard {
  date: string;
  students: {
    total: number;
    newThisMonth: number;
    /** Null until a register has been submitted today. */
    presentPercent: number | null;
    trend: DashboardMonthCount[];
  };
  teachers: {
    total: number;
    presentToday: number;
    onLeaveToday: number;
    trend: DashboardMonthCount[];
  };
  announcements: {
    active: number;
    scheduled: number;
    postedThisWeek: number;
    trend: DashboardMonthCount[];
    recent: DashboardAnnouncement[];
  };
  complaints: {
    open: number;
    inProgress: number;
    trend: DashboardMonthCount[];
    recent: DashboardComplaint[];
  };
  /** This year and the two before it, oldest first; the last one is the current month. */
  feeMonths: DashboardFeeMonth[];
}
