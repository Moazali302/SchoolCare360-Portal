import { describe, expect, it } from 'vitest';
import { ExamDraft, copyPapers, fillEmptyDates, markError, newPaper, validateExam, withExamDate } from './exam.utils';

const paper = (change = {}) =>
  newPaper({ subject: 'Mathematics', examDate: '2026-12-15', resultDueDate: '2026-12-20', ...change });
const draft = (papers = [paper()], change: Partial<ExamDraft> = {}): ExamDraft => ({
  name: 'Mid-Term',
  startDate: '2026-12-15',
  endDate: '2026-12-22',
  classIds: ['a'],
  papers: { a: papers },
  ...change,
});

describe('exam utils', () => {
  it('accepts a complete exam and allows a paper without a teacher', () => {
    expect(validateExam(draft()).isValid).toBe(true);
  });

  it('points at the wrong field of the wrong row', () => {
    const errorOf = (change: object) => {
      const row = paper(change);
      return validateExam(draft([row])).papers[row.key];
    };
    expect(errorOf({ subject: ' ' })?.subject).toBeTruthy();
    expect(errorOf({ examDate: '2026-12-23' })?.examDate).toBeTruthy();
    expect(errorOf({ passMarks: 101 })?.passMarks).toBeTruthy();
    expect(errorOf({ totalMarks: null })?.totalMarks).toBeTruthy();
    expect(errorOf({ resultDueDate: '2026-12-14' })?.resultDueDate).toBeTruthy();
  });

  it('rejects a repeated subject, a shared slot and a class without subjects', () => {
    const second = paper({ subject: 'mathematics ', examDate: '2026-12-16' });
    expect(validateExam(draft([paper(), second])).papers[second.key].subject).toBe('Already added.');
    const clash = paper({ subject: 'English' });
    expect(validateExam(draft([paper(), clash])).papers[clash.key].startTime).toBeTruthy();
    expect(validateExam(draft([])).classIds).toEqual(['a']);
  });

  it('spreads empty rows over free school days and stops at the end date', () => {
    // 19 Dec 2026 is a Saturday, so 20 Dec is skipped.
    const rows = fillEmptyDates(
      [paper({ examDate: '2026-12-19' }), newPaper(), newPaper(), newPaper()],
      '2026-12-18',
      '2026-12-21',
    );
    expect(rows.map(({ examDate }) => examDate)).toEqual(['2026-12-19', '2026-12-18', '2026-12-21', '']);
    expect(rows[1].resultDueDate).toBe('2026-12-23');
  });

  it('keeps a due date that is still valid when the exam date moves', () => {
    expect(withExamDate(paper(), '2026-12-16').resultDueDate).toBe('2026-12-20');
    expect(withExamDate(paper(), '2026-12-21').resultDueDate).toBe('2026-12-26');
  });

  it('copies subjects without touching marked rows or losing ids', () => {
    const marked = paper({ id: 1, hasMarks: true, totalMarks: 50 });
    const english = paper({ id: 2, subject: 'English' });
    const source = [paper({ id: 9 }), paper({ id: 8, subject: 'english', totalMarks: 75 }), paper({ id: 7, subject: 'Urdu' })];
    const rows = copyPapers(source, [marked, english]);
    expect(rows.map(({ id, totalMarks }) => [id, totalMarks])).toEqual([[1, 50], [2, 75], [undefined, 100]]);
  });

  it('checks typed marks', () => {
    expect(['', '0', '78.5', '100'].map((value) => markError(value, 100))).toEqual(['', '', '', '']);
    for (const value of ['-1', 'abc', '1.234', '100.5']) expect(markError(value, 100)).toBeTruthy();
  });
});
