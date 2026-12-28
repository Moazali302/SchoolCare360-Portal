export type SchoolAnnouncementRecipient =
  | 'all'
  | 'students'
  | 'teachers'
  | 'staff'
  | 'parents';

export type SchoolAnnouncementPriority = 'NORMAL' | 'URGENT' | 'IMPORTANT';
export type AnnouncementPublishOption = 'now' | 'schedule';

export interface AnnouncementOption<T extends string = string> {
  value: T;
  label: string;
}

export interface SchoolAnnouncementOptions {
  recipients: AnnouncementOption<SchoolAnnouncementRecipient>[];
  priorities: AnnouncementOption<SchoolAnnouncementPriority>[];
  publishOptions: AnnouncementOption<AnnouncementPublishOption>[];
}

export interface SchoolAnnouncement {
  id: string | number;
  title: string;
  message: string;
  target?: SchoolAnnouncementRecipient;
  audienceLabel?: string | null;
  audienceType?: string;
  targetPlan?: string | { name?: string; value?: string } | null;
  source?: 'school' | 'super-admin';
  priority?: SchoolAnnouncementPriority;
  status?: string;
  publishedAt?: string | null;
  scheduledAt?: string | null;
  createdAt?: string | null;
}

export interface SchoolAnnouncementPage {
  items: SchoolAnnouncement[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreateSchoolAnnouncementPayload {
  title: string;
  message: string;
  target: SchoolAnnouncementRecipient;
  priority: SchoolAnnouncementPriority;
  scheduledAt?: string;
}

/** An announcement as a teacher or student sees it. */
export interface ReceivedAnnouncement {
  id: string;
  title: string;
  message: string;
  priority: SchoolAnnouncementPriority;
  /** The class it was sent to, otherwise the group. */
  audienceLabel: string;
  createdByName: string | null;
  publishedAt: string;
}

export interface ReceivedAnnouncementPage {
  items: ReceivedAnnouncement[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AnnouncementClass {
  id: string;
  label: string;
}

export interface CreateClassAnnouncementPayload {
  classId: string;
  title: string;
  message: string;
  priority: SchoolAnnouncementPriority;
}
