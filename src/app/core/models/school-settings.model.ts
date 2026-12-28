export const LOGO_MAX_BYTES = 2 * 1024 * 1024;
export const LOGO_TYPES = ['image/png', 'image/jpeg'];

/** Same limits as the backend. */
export const CAMPUS_RADIUS = { min: 50, max: 500, step: 5, presets: [100, 150, 200, 300] } as const;

export interface SchoolProfilePayload {
  schoolName: string;
  principalName: string;
  phone: string;
  email: string;
  address: string;
  city: string;
}

export interface SchoolProfile {
  schoolName: string;
  principalName: string;
  phone: string | null;
  email: string | null;
  address: string;
  city: string | null;
  hasLogo: boolean;
}

/** Printed on fee vouchers. */
export interface SchoolFeeAccount {
  bankName: string;
  accountTitle: string;
  /** Account number or IBAN. */
  accountNumber: string;
}

export interface CampusLocationPayload {
  campusName: string;
  address: string;
  latitude: number;
  longitude: number;
  radius: number;
  /** "HH:mm" */
  checkInTime: string;
}

export interface CampusLocation extends Omit<CampusLocationPayload, 'latitude' | 'longitude'> {
  /** Null until the admin has set the location. */
  latitude: number | null;
  longitude: number | null;
}
