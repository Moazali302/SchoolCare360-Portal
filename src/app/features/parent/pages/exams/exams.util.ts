import { BadgeTone } from '@app/shared/components/badge/badge';

/** The marks every paper is out of, or null when they differ. */
export function sameTotal(papers: { totalMarks: number }[]): number | null {
  const [first] = papers;
  return first && papers.every(({ totalMarks }) => totalMarks === first.totalMarks)
    ? first.totalMarks
    : null;
}

/** 1 → "1st", 12 → "12th", 23 → "23rd" */
export function ordinal(value: number): string {
  const suffixes: Partial<Record<Intl.LDMLPluralRule, string>> = {
    one: 'st',
    two: 'nd',
    few: 'rd',
  };
  const rule = new Intl.PluralRules('en-US', { type: 'ordinal' }).select(value);
  return `${value}${suffixes[rule] ?? 'th'}`;
}

/** Only the best and the failing grades stand out. */
export function gradeTone(grade: string): BadgeTone {
  switch (grade) {
    case 'A+':
      return 'warning';
    case 'A':
      return 'info';
    case 'F':
      return 'danger';
    default:
      return 'neutral';
  }
}
