export type ExamType = 'mid_term' | 'final_term' | 'monthly_test' | 'quiz';
export type ExamStatus = 'draft' | 'published';
export type ExamPaperStatus = 'unassigned' | 'assigned' | 'in_progress' | 'needs_review' | 'approved';

export const EXAM_TYPES: { value: ExamType; label: string }[] = [
  { value: 'mid_term', label: 'Mid-Term' },
  { value: 'final_term', label: 'Final Term' },
  { value: 'monthly_test', label: 'Monthly Test' },
  { value: 'quiz', label: 'Quiz' },
];

export const EXAM_PAPER_STATUS_LABELS: Record<ExamPaperStatus, string> = {
  unassigned: 'Unassigned',
  assigned: 'Assigned',
  in_progress: 'In progress',
  needs_review: 'Needs review',
  approved: 'Approved',
};

export const EXAM_NAME_MAX_LENGTH = 100;
export const EXAM_SUBJECT_MAX_LENGTH = 50;
export const EXAM_NOTE_MAX_LENGTH = 500;
export const EXAM_REMARK_MAX_LENGTH = 200;
export const EXAM_MAX_TOTAL_MARKS = 1000;

export interface Exam {
  id: number;
  name: string;
  type: ExamType;
  status: ExamStatus;
  startDate: string;
  endDate: string;
}

export interface ExamPaper {
  id: number;
  examId: number;
  examName: string;
  examStatus: ExamStatus;
  classId: string;
  className: string;
  section: string;
  subject: string;
  examDate: string;
  startTime: string;
  totalMarks: number;
  passMarks: number;
  teacherId: number | null;
  teacherName: string | null;
  resultDueDate: string;
  instructions: string | null;
  reviewNote: string | null;
  submittedAt: string | null;
  approvedAt: string | null;
  status: ExamPaperStatus;
  marksEntered: number;
  totalStudents: number;
}

export interface ExamDetail extends Exam {
  papers: ExamPaper[];
}

export interface ExamClassSummary {
  classId: string;
  className: string;
  section: string;
  students: number;
  papers: number;
  assigned: number;
}

export interface ExamSummary {
  exam: Exam;
  totals: {
    papers: number;
    assigned: number;
    teachers: number;
    submitted: number;
    needsReview: number;
  };
  classes: ExamClassSummary[];
  subjects: string[];
}

export interface ExamPaperPage {
  items: ExamPaper[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ExamPaperQuery {
  page: number;
  limit: number;
  status?: ExamPaperStatus;
  search?: string;
  classId?: string;
  subject?: string;
}

export interface ExamPaperPayload {
  id?: number;
  classId: string;
  subject: string;
  examDate: string;
  startTime: string;
  totalMarks: number;
  passMarks: number;
  teacherId: number | null;
  resultDueDate: string;
}

export interface SaveExamPayload extends Omit<Exam, 'id'> {
  papers: ExamPaperPayload[];
}

export interface PaperTeacherOption {
  id: number;
  name: string;
  teachesSubject: boolean;
  papersToCheck: number;
}

export interface AssignPaperPayload {
  teacherId: number;
  resultDueDate: string;
  instructions?: string;
}

export interface StudentMark {
  studentId: string;
  rollNo: string;
  name: string;
  marks: number | null;
  isAbsent: boolean;
  remark: string | null;
}

export interface PaperMarks extends ExamPaper {
  canEnterMarks: boolean;
  students: StudentMark[];
}

export interface SavePaperMarksPayload {
  submit: boolean;
  entries: { studentId: string; marks: number | null; isAbsent: boolean; remark?: string }[];
}
