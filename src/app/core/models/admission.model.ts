export type AdmissionStatus = 'new' | 'contacted' | 'visited' | 'admitted' | 'lost';
export type AdmissionSource =
  'walk_in' | 'phone' | 'referral' | 'social_media' | 'website' | 'other';
export type AdmissionDue = 'today' | 'overdue';

export const ADMISSION_NAME_MAX_LENGTH = 150;
export const ADMISSION_NOTE_MAX_LENGTH = 500;

export const ADMISSION_STATUS_LABELS: Record<AdmissionStatus, string> = {
  new: 'New',
  contacted: 'Contacted',
  visited: 'Visited school',
  admitted: 'Admitted',
  lost: 'Not coming',
};

export const ADMISSION_SOURCE_LABELS: Record<AdmissionSource, string> = {
  walk_in: 'Came to school',
  phone: 'Phone call',
  referral: 'Told by someone',
  social_media: 'Social media',
  website: 'Website',
  other: 'Other',
};

export interface Inquiry {
  id: number;
  studentName: string;
  guardianName: string;
  phone: string;
  classId: string | null;
  className: string | null;
  previousSchool: string | null;
  source: AdmissionSource;
  status: AdmissionStatus;
  /** "YYYY-MM-DD" */
  nextFollowUp: string | null;
  isOverdue: boolean;
  /** The student it became. */
  studentId: string | null;
  createdAt: string;
}

export interface InquiryDetail extends Inquiry {
  /** Newest first. */
  followUps: {
    id: number;
    note: string;
    status: AdmissionStatus;
    author: string | null;
    createdAt: string;
  }[];
}

export interface InquirySummary {
  open: number;
  dueToday: number;
  overdue: number;
  admittedThisMonth: number;
}

export interface InquiryFilters {
  search?: string;
  status?: AdmissionStatus | '';
  due?: AdmissionDue | '';
}

export interface UpdateInquiryPayload {
  studentName: string;
  guardianName: string;
  phone: string;
  classId?: string;
  previousSchool?: string;
  source: AdmissionSource;
}

export interface CreateInquiryPayload extends UpdateInquiryPayload {
  nextFollowUp?: string;
  note?: string;
}

export interface FollowUpPayload {
  note: string;
  status: AdmissionStatus;
  nextFollowUp?: string;
}

/** Nobody has to be called about these any more. */
export const isClosedAdmission = (status: AdmissionStatus): boolean =>
  status === 'admitted' || status === 'lost';
