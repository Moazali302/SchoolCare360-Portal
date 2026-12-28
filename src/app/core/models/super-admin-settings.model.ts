export interface SuperAdminProfilePayload {
  name: string;
  email: string;
  phone: string | null;
}

export interface SuperAdminProfile extends SuperAdminProfilePayload {
  role: string;
  hasPhoto: boolean;
}

export interface UpdatedSuperAdminProfile extends SuperAdminProfile {
  /** The new email while it waits for its code; null when the email is unchanged. */
  pendingEmail: string | null;
}
