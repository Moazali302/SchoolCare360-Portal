import { describe, expect, it } from 'vitest';
import { CheckIn } from '@app/core/models/teacher-attendance.model';
import { distanceInMetres, formatDistance, pointToTheEast } from './geo.util';
import {
  dayStatusLabel,
  formatLeaveDates,
  formatMinutes,
  locationLabel,
} from './staff-attendance.util';

const checkIn = (change: Partial<CheckIn>) =>
  ({ distance: 38, radius: 150, lateMinutes: 0, ...change }) as CheckIn;

describe('staff attendance labels', () => {
  it('formats minutes', () => {
    expect([24, 60, 65].map(formatMinutes)).toEqual(['24 min', '1 h', '1 h 5 min']);
  });

  it('adds the delay to late days only', () => {
    expect(dayStatusLabel('late', checkIn({ lateMinutes: 24 }))).toBe('Late · 24 min');
    expect(dayStatusLabel('flagged', checkIn({ lateMinutes: 24 }))).toBe('Flagged');
    expect(dayStatusLabel('not_marked', null)).toBe('Not marked');
  });

  it('says on which side of the radius a check-in was', () => {
    expect(locationLabel(checkIn({ distance: 150 }))).toBe('Inside · 150 m');
    expect(locationLabel(checkIn({ distance: 3240 }))).toBe('Outside · 3.2 km');
    expect(locationLabel(null)).toBe('No location');
  });

  it('shortens leave dates in the same month or year', () => {
    const dates = (fromDate: string, toDate: string) => formatLeaveDates({ fromDate, toDate });
    expect(dates('2026-11-24', '2026-11-24')).toBe('24 Nov 2026');
    expect(dates('2026-11-27', '2026-11-28')).toBe('27 – 28 Nov 2026');
    expect(dates('2026-11-30', '2026-12-02')).toBe('30 Nov – 2 Dec 2026');
    expect(dates('2026-12-31', '2027-01-01')).toBe('31 Dec 2026 – 1 Jan 2027');
  });
});

describe('distances', () => {
  const campus = { latitude: 31.5204, longitude: 74.3587 };

  it('moves east by the given metres', () => {
    expect(distanceInMetres(campus, pointToTheEast(campus, 150))).toBe(150);
  });

  it('switches to kilometres', () => {
    expect([38, 999, 1000].map(formatDistance)).toEqual(['38 m', '999 m', '1.0 km']);
  });
});
