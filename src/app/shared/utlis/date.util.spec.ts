import { daysBetween, formatDayRange, toDateKey } from './date.util';

describe('date utils', () => {
  it('keeps the local day', () => {
    expect(toDateKey(new Date(2026, 0, 5, 0, 5))).toBe('2026-01-05');
  });

  it('names a range of days once per month', () => {
    expect(formatDayRange('2026-10-12', '2026-10-16')).toBe('October 12 to 16');
    expect(formatDayRange('2026-10-26', '2026-11-12')).toBe('October 26 to November 12');
    expect(formatDayRange('2026-10-26', '2026-10-26')).toBe('October 26');
  });

  it('counts days in both directions', () => {
    expect(daysBetween('2026-12-30', '2027-01-02')).toBe(3);
    expect(daysBetween('2026-10-14', '2026-10-10')).toBe(-4);
  });
});
