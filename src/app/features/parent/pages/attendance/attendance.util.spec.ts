import { AttendanceDay } from '@app/core/models/student-portal.model';
import { attendanceStat, buildCalendar } from './attendance.util';

const day = (date: string): AttendanceDay => ({
  date,
  status: 'present',
  missedClasses: 0,
  remark: null,
  leave: null,
});

describe('attendance utils', () => {
  it('puts the days of a month under their weekday, without the weekend', () => {
    // October 2026 starts on a Thursday and ends on a Saturday.
    const weeks = buildCalendar('2026-10', [day('2026-10-02')]);
    expect(weeks.length).toBe(5);
    expect(weeks.every((week) => week.length === 5)).toBe(true);
    expect(weeks[0].map((cell) => cell?.date ?? null)).toEqual([
      null,
      null,
      null,
      '2026-10-01',
      '2026-10-02',
    ]);
    expect(weeks[0][4]?.record?.status).toBe('present');
    expect(weeks[4][4]?.date).toBe('2026-10-30');
  });

  it('adds Saturday when the school was open on one', () => {
    const weeks = buildCalendar('2026-08', [day('2026-08-08')]);
    expect(weeks[0].map((cell) => cell?.date ?? null)).toEqual([
      null,
      null,
      null,
      null,
      null,
      '2026-08-01',
    ]);
    expect(weeks[1][5]?.record).toBeDefined();
  });

  it('starts at the first school day when a month begins on a weekend', () => {
    // August 2026 starts on a Saturday.
    expect(buildCalendar('2026-08', [])[0][0]?.date).toBe('2026-08-03');
  });

  it('puts the attendance in words', () => {
    expect(attendanceStat({ percent: null, change: null })).toEqual({
      value: '—',
      note: 'Not marked yet',
      tone: 'neutral',
    });
    expect(attendanceStat({ percent: 96, change: 1 })).toEqual({
      value: '96%',
      note: '+1% from last month',
      tone: 'success',
    });
    expect(attendanceStat({ percent: 90, change: -4 }).tone).toBe('danger');
  });
});
