export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  avatarUrl?: '';
  initials: string;
}

export interface UserProfile {
  name: string;
  email: string;
  role: string;
  lastLogin: string | null;
  /** Null for users without a school, such as the Super Admin. */
  schoolName?: string | null;
}

export interface LanguageOption {
  code: string;
  label: string;
}
 