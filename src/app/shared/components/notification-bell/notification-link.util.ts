import { Role } from '@app/core/constants/roles.constants';
import { AppNotification, NotificationType } from '@app/core/models/notification.model';

type Links = Partial<Record<NotificationType, string | ((id: string) => string)>>;

/** The screen each notification is about, for the role that receives it. */
const LINKS: Record<Role, Links> = {
  [Role.SUPER_ADMIN]: {
    complaint_raised: '/super-admin/complaints',
    demo_request: '/super-admin/demo-requests',
    contact_message: '/super-admin/contact-messages',
    website_review: '/super-admin/reviews',
    school_registered: '/super-admin/schools',
    plan_expiring: '/super-admin/subscriptions',
  },
  [Role.ADMIN]: {
    leave_requested: '/admin/attendance?tab=leaves',
    student_leave_requested: '/admin/attendance?tab=student-leaves',
    check_in_flagged: '/admin/attendance?tab=teachers',
    complaint_received: '/admin/complaints',
    raised_complaint_answered: '/admin/complaints?tab=mine',
    admission_inquiry: (id) => `/admin/admissions?inquiry=${id}`,
    // The school renews its plan by writing to the super admin.
    plan_expiring: '/admin/complaints/raise',
    result_submitted: (id) => `/admin/exams/papers/${id}`,
    announcement: '/admin/announcements',
    expense_due: '/admin/expenses',
  },
  [Role.TEACHER]: {
    leave_decided: '/teacher/leaves',
    student_leave_requested: '/teacher/leaves?view=students',
    check_in_reviewed: '/teacher/attendance?tab=mine',
    complaint_answered: (id) => `/teacher/complaints/${id}`,
    exam_paper: (id) => `/teacher/exams/${id}`,
    exam_duty: '/teacher/duties',
    substitution: '/teacher/duties',
    timetable: '/teacher/classes',
    announcement: '/teacher/announcements',
    salary_paid: (id) => `/teacher/salary/${id}`,
  },
  [Role.STUDENT]: {
    student_leave_decided: '/parent/attendance',
    absent: '/parent/attendance',
    complaint_answered: (id) => `/parent/complaints/${id}`,
    exam_published: '/parent/exams',
    result_published: '/parent/exams/results',
    fee_voucher: '/parent/fees',
    fee_payment: '/parent/fees',
    fee_due: '/parent/fees',
    timetable: '/parent/schedule',
    announcement: '/parent/announcements',
  },
};

/** Null when there is nothing to open, such as a type this version does not know. */
export function notificationLink(
  { type, referenceId }: Pick<AppNotification, 'type' | 'referenceId'>,
  role: string,
): string | null {
  const link = LINKS[role.toLowerCase() as Role]?.[type];
  if (typeof link !== 'function') return link ?? null;
  if (referenceId) return link(encodeURIComponent(referenceId));
  // About several records: the list they are in.
  return link('').replace(/\/$/, '');
}
