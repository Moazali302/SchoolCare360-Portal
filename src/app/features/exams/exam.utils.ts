import {
  EXAM_MAX_TOTAL_MARKS,
  EXAM_NAME_MAX_LENGTH,
  EXAM_SUBJECT_MAX_LENGTH,
  ExamPaper,
  ExamPaperPayload,
} from '@app/core/models/exam.model';

const SUBJECT_MIN_LENGTH = 2;
const DAYS_TO_CHECK = 5;
const DEFAULT_START_TIME = '09:00';
const DEFAULT_TOTAL = 100;
const DEFAULT_PASS = 40;

/** One editable row of the date sheet; `key` stays stable while the user types. */
export interface PaperDraft {
  key: number;
  id?: number;
  subject: string;
  examDate: string;
  startTime: string;
  totalMarks: number | null;
  passMarks: number | null;
  teacherId: number | null;
  resultDueDate: string;
  /** Marks exist, so subject, date and total are fixed. */
  hasMarks: boolean;
  /** The result is submitted, so the teacher is fixed too. */
  isSubmitted: boolean;
}

export type PaperField = 'subject' | 'examDate' | 'startTime' | 'totalMarks' | 'passMarks' | 'resultDueDate';
export type PaperErrors = Partial<Record<PaperField, string>>;

export interface ExamDraft {
  name: string;
  startDate: string;
  endDate: string;
  classIds: readonly string[];
  papers: Readonly<Record<string, readonly PaperDraft[]>>;
}

export interface ExamErrors {
  name?: string;
  startDate?: string;
  endDate?: string;
  classes?: string;
  /** Keyed by PaperDraft.key. */
  papers: Record<number, PaperErrors>;
  /** Classes with an invalid row, or with no rows at all. */
  classIds: string[];
  isValid: boolean;
}

let nextKey = 1;

export function newPaper(change: Partial<PaperDraft> = {}): PaperDraft {
  return {
    subject: '',
    examDate: '',
    startTime: DEFAULT_START_TIME,
    totalMarks: DEFAULT_TOTAL,
    passMarks: DEFAULT_PASS,
    teacherId: null,
    resultDueDate: '',
    hasMarks: false,
    isSubmitted: false,
    ...change,
    key: nextKey++,
  };
}

export function toDraft(paper: ExamPaper): PaperDraft {
  return newPaper({
    id: paper.id,
    subject: paper.subject,
    examDate: paper.examDate,
    startTime: paper.startTime,
    totalMarks: paper.totalMarks,
    passMarks: paper.passMarks,
    teacherId: paper.teacherId,
    resultDueDate: paper.resultDueDate,
    hasMarks: paper.marksEntered > 0,
    isSubmitted: !!paper.submittedAt,
  });
}

export function toPayload(classId: string, paper: PaperDraft): ExamPaperPayload {
  return {
    ...(paper.id ? { id: paper.id } : {}),
    classId,
    subject: paper.subject.trim(),
    examDate: paper.examDate,
    startTime: paper.startTime,
    totalMarks: paper.totalMarks ?? 0,
    passMarks: paper.passMarks ?? 0,
    teacherId: paper.teacherId,
    resultDueDate: paper.resultDueDate,
  };
}

/** Works on "YYYY-MM-DD" in UTC, so no time zone can shift the day. */
export function addDays(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(value.getTime())) return '';
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

const isSunday = (date: string): boolean => new Date(`${date}T00:00:00Z`).getUTCDay() === 0;

/** Moves the due date along when it is empty or would fall before the exam. */
export function withExamDate(paper: PaperDraft, examDate: string): PaperDraft {
  const needsDueDate = !!examDate && (!paper.resultDueDate || paper.resultDueDate < examDate);
  return {
    ...paper,
    examDate,
    resultDueDate: needsDueDate ? addDays(examDate, DAYS_TO_CHECK) : paper.resultDueDate,
  };
}

/** Gives rows without a date the next free day of the exam, one paper a day, no Sundays. */
export function fillEmptyDates(papers: readonly PaperDraft[], startDate: string, endDate: string): PaperDraft[] {
  const used = new Set(papers.map(({ examDate }) => examDate));
  let day = startDate;

  return papers.map((paper) => {
    if (paper.examDate || !startDate || !endDate) return paper;
    while (day && day <= endDate && (used.has(day) || isSunday(day))) day = addDays(day, 1);
    if (!day || day > endDate) return paper;
    used.add(day);
    return withExamDate(paper, day);
  });
}

/**
 * Copies the source rows onto another class. A subject the class already has
 * keeps its own row (and id); rows with marks are never touched.
 */
export function copyPapers(source: readonly PaperDraft[], target: readonly PaperDraft[]): PaperDraft[] {
  const subjectKey = (paper: PaperDraft) => paper.subject.trim().toLowerCase();
  const locked = target.filter(({ hasMarks }) => hasMarks);
  const lockedSubjects = new Set(locked.map(subjectKey));
  const ids = new Map(target.map((paper) => [subjectKey(paper), paper.id]));

  return [
    ...locked,
    ...source
      .filter((paper) => !lockedSubjects.has(subjectKey(paper)))
      .map((paper) => newPaper({ ...paper, id: ids.get(subjectKey(paper)), hasMarks: false, isSubmitted: false })),
  ];
}

/** Same rules as the API, so problems show next to their field before saving. */
export function validateExam(draft: ExamDraft): ExamErrors {
  const errors: ExamErrors = { papers: {}, classIds: [], isValid: false };
  const name = draft.name.trim();
  if (!name) errors.name = 'Enter an exam name.';
  else if (name.length > EXAM_NAME_MAX_LENGTH) errors.name = `Use at most ${EXAM_NAME_MAX_LENGTH} characters.`;
  if (!draft.startDate) errors.startDate = 'Select a start date.';
  if (!draft.endDate) errors.endDate = 'Select an end date.';
  else if (draft.endDate < draft.startDate) errors.endDate = 'End date must be on or after the start date.';
  if (!draft.classIds.length) errors.classes = 'Select at least one class.';

  for (const classId of draft.classIds) {
    const papers = draft.papers[classId] ?? [];
    const subjects = new Set<string>();
    const slots = new Set<string>();
    let isClassValid = papers.length > 0;

    for (const paper of papers) {
      const paperErrors = validatePaper(paper, draft);
      const subject = paper.subject.trim().toLowerCase();
      const slot = `${paper.examDate}|${paper.startTime}`;
      if (!paperErrors.subject && subjects.has(subject)) paperErrors.subject = 'Already added.';
      if (!paperErrors.examDate && !paperErrors.startTime && slots.has(slot)) {
        paperErrors.startTime = 'Another paper is at this time.';
      }
      subjects.add(subject);
      slots.add(slot);

      if (Object.keys(paperErrors).length) {
        errors.papers[paper.key] = paperErrors;
        isClassValid = false;
      }
    }
    if (!isClassValid) errors.classIds.push(classId);
  }

  errors.isValid =
    !errors.name && !errors.startDate && !errors.endDate && !errors.classes && !errors.classIds.length;
  return errors;
}

function validatePaper(paper: PaperDraft, { startDate, endDate }: ExamDraft): PaperErrors {
  const errors: PaperErrors = {};
  const { length } = paper.subject.trim();
  const { totalMarks, passMarks } = paper;

  if (length < SUBJECT_MIN_LENGTH || length > EXAM_SUBJECT_MAX_LENGTH) {
    errors.subject = `Enter ${SUBJECT_MIN_LENGTH}–${EXAM_SUBJECT_MAX_LENGTH} characters.`;
  }
  if (!paper.examDate) errors.examDate = 'Select a date.';
  else if ((startDate && paper.examDate < startDate) || (endDate && paper.examDate > endDate)) {
    errors.examDate = 'Must be within the exam dates.';
  }
  if (!paper.startTime) errors.startTime = 'Select a time.';
  if (totalMarks === null || !Number.isInteger(totalMarks) || totalMarks < 1 || totalMarks > EXAM_MAX_TOTAL_MARKS) {
    errors.totalMarks = `1–${EXAM_MAX_TOTAL_MARKS}`;
  }
  if (passMarks === null || !Number.isInteger(passMarks) || passMarks < 0) errors.passMarks = 'Enter marks.';
  else if (totalMarks !== null && passMarks > totalMarks) errors.passMarks = 'Above total.';
  if (!paper.resultDueDate) errors.resultDueDate = 'Select a date.';
  else if (paper.examDate && paper.resultDueDate < paper.examDate) {
    errors.resultDueDate = 'Must be on or after the exam.';
  }
  return errors;
}

/** Message for a typed mark; empty text is "not entered yet", not an error. */
export function markError(marks: string, totalMarks: number): string {
  const text = marks.trim();
  if (!text) return '';
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return 'Enter a number.';
  return Number(text) > totalMarks ? `Maximum is ${totalMarks}.` : '';
}
