export type ContactMessageStatus = 'new' | 'replied' | 'closed';

export interface ContactMessage {
  id: number;
  full_name: string;
  school_name: string | null;
  email: string;
  phone: string;
  message: string;
  status: ContactMessageStatus;
  created_at: string;
}
