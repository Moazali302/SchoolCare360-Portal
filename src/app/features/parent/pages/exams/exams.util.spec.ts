import { gradeTone, ordinal, sameTotal } from './exams.util';

describe('exam utils', () => {
  it('names a position', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 102].map(ordinal)).toEqual([
      '1st',
      '2nd',
      '3rd',
      '4th',
      '11th',
      '12th',
      '13th',
      '21st',
      '102nd',
    ]);
  });

  it('knows when all papers are out of the same marks', () => {
    expect(sameTotal([{ totalMarks: 50 }, { totalMarks: 50 }])).toBe(50);
    expect(sameTotal([{ totalMarks: 50 }, { totalMarks: 100 }])).toBeNull();
    expect(sameTotal([])).toBeNull();
  });

  it('marks the best and the failing grades', () => {
    expect(['A+', 'A', 'C', 'F'].map(gradeTone)).toEqual(['warning', 'info', 'neutral', 'danger']);
  });
});
