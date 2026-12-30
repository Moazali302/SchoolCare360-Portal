export type CertificateType = 'leaving' | 'character';
/** What a student who left becomes. */
export type LeftStatus = 'StruckOff' | 'PassOut';

export const CERTIFICATE_TEXT_MAX_LENGTH = 200;
export const CERTIFICATE_TITLES: Record<CertificateType, string> = {
  leaving: 'School Leaving Certificate',
  character: 'Character Certificate',
};

/** The student as they were on the day of issue. */
export interface CertificateData {
  studentName: string;
  fatherName: string;
  gender: string;
  dob: string;
  rollNo: string;
  className: string | null;
  admissionDate: string;
  leavingDate: string | null;
  conduct: string;
  reason: string | null;
  remarks: string | null;
}

export interface Certificate {
  id: number;
  type: CertificateType;
  /** "SLC-0012" */
  number: string;
  issueDate: string;
  isCancelled: boolean;
  data: CertificateData;
}

export interface IssueCertificatePayload {
  type: CertificateType;
  studentId: string;
  issueDate: string;
  conduct: string;
  leavingDate?: string;
  reason?: string;
  remarks?: string;
  studentStatus?: LeftStatus;
}

export interface CardsQuery {
  classId: string;
  studentId?: string;
}

interface CardStudent {
  studentId: string;
  studentName: string;
  fatherName: string;
  rollNo: string;
}

export interface AdmitCard extends CardStudent {
  papers: {
    subject: string;
    examDate: string;
    startTime: string;
    roomName: string | null;
    seatNo: number | null;
  }[];
}

export interface ResultCard extends CardStudent {
  subjects: {
    subject: string;
    marks: number | null;
    isAbsent: boolean;
    totalMarks: number;
    passMarks: number;
    isPassed: boolean;
    grade: string;
  }[];
  marks: number;
  totalMarks: number;
  percent: number;
  grade: string;
  isPassed: boolean;
  /** Null until every paper of the class is approved. */
  position: number | null;
  students: number;
}

export interface CardSheet<T> {
  examName: string;
  className: string;
  cards: T[];
}

export interface ResultCardSheet extends CardSheet<ResultCard> {
  pendingPapers: number;
}
