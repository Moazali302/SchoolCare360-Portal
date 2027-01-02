/** Same values as `NotificationTypeEnum` of the API. */
export type NotificationType =
  | 'leave_requested'
  | 'leave_decided'
  | 'student_leave_requested'
  | 'student_leave_decided'
  | 'check_in_flagged'
  | 'check_in_reviewed'
  | 'complaint_received'
  | 'complaint_answered'
  | 'complaint_raised'
  | 'raised_complaint_answered'
  | 'exam_paper'
  | 'exam_published'
  | 'exam_duty'
  | 'result_submitted'
  | 'result_published'
  | 'substitution'
  | 'absent'
  | 'fee_voucher'
  | 'fee_payment'
  | 'fee_due'
  | 'timetable'
  | 'admission_inquiry'
  | 'announcement'
  | 'demo_request'
  | 'contact_message'
  | 'website_review'
  | 'school_registered'
  | 'plan_expiring'
  | 'salary_paid'
  | 'expense_due';

export interface AppNotification {
  id: number;
  type: NotificationType;
  title: string;
  message: string;
  /** Id of the record it is about. */
  referenceId: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationList {
  /** Newest first. */
  items: AppNotification[];
  hasMore: boolean;
  unread: number;
}
