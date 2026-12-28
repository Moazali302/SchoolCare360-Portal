import { addMonths, isMonthValue } from './month.util';

describe('month utils', () => {
  it('steps over the end of a year', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2027-01', -1)).toBe('2026-12');
  });

  it('accepts real months only', () => {
    expect(isMonthValue('2026-12')).toBe(true);
    expect(isMonthValue('2026-13')).toBe(false);
    expect(isMonthValue('')).toBe(false);
    expect(isMonthValue(null)).toBe(false);
  });
});
