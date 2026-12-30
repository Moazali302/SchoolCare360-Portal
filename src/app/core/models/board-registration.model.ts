export const BOARD_TEXT_MAX_LENGTH = 100;
export const BOARD_PHOTO_MAX_BYTES = 500 * 1024;
export const BOARD_PHOTO_TYPES = ['image/png', 'image/jpeg'];

export type BoardGroup =
  'science' | 'computer_science' | 'arts' | 'commerce' | 'pre_medical' | 'pre_engineering';

export const BOARD_GROUP_LABELS: Record<BoardGroup, string> = {
  science: 'Science (Biology)',
  computer_science: 'Science (Computer)',
  arts: 'Arts',
  commerce: 'Commerce',
  pre_medical: 'Pre-Medical',
  pre_engineering: 'Pre-Engineering',
};

/** What the board asks for on top of the student record. Null until filled in. */
export interface BoardDetails {
  bForm: string | null;
  fatherCnic: string | null;
  motherName: string | null;
  religion: string | null;
  group: BoardGroup | null;
  identificationMark: string | null;
  registrationNo: string | null;
}

export interface BoardStudent extends BoardDetails {
  id: string;
  rollNo: string;
  name: string;
  fatherName: string;
  gender: string;
  dob: string;
  phone: string | null;
  address: string | null;
  hasPhoto: boolean;
  /** What the board still needs: empty, or a number that cannot be right. */
  missing: BoardField[];
}

export type BoardField = Exclude<keyof BoardStudent, 'id' | 'missing'>;

/** Also the columns of the exported file, in this order. */
export const BOARD_FIELD_LABELS: Record<BoardField, string> = {
  registrationNo: 'Registration No',
  rollNo: 'Class Roll No',
  name: 'Student Name',
  fatherName: 'Father Name',
  motherName: 'Mother Name',
  dob: 'Date of Birth',
  gender: 'Gender',
  bForm: 'B-Form No',
  fatherCnic: 'Father CNIC',
  religion: 'Religion',
  group: 'Group',
  phone: 'Mobile No',
  address: 'Address',
  identificationMark: 'Identification Mark',
  hasPhoto: 'Photo',
};

export interface BoardClass {
  className: string;
  students: BoardStudent[];
}

export type SaveBoardDetailsPayload = { [Field in keyof BoardDetails]: string };
