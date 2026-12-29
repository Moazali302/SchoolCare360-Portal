export type WebsiteReviewStatus = 'new' | 'approved' | 'rejected';

/** A review sent from the website. It is shown there while its status is `approved`. */
export interface WebsiteReview {
  id: number;
  full_name: string;
  /** School and role, as the sender wrote them. */
  school_name: string;
  email: string;
  phone: string;
  rating: number;
  message: string;
  status: WebsiteReviewStatus;
  created_at: string;
}
