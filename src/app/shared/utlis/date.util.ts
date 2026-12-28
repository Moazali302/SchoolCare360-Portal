import { formatDate } from '@angular/common';

/** Local calendar date as "YYYY-MM-DD" (toISOString would shift the day near midnight). */
export function toDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${String(date.getDate()).padStart(2, '0')}`;
}

/** "October 12 to 16", "October 26 to November 12" or "October 26" */
export function formatDayRange(from: string, to: string): string {
  const start = formatDate(from, 'MMMM d', 'en-US');
  if (from === to) return start;
  const sameMonth = from.slice(0, 7) === to.slice(0, 7);
  return `${start} to ${formatDate(to, sameMonth ? 'd' : 'MMMM d', 'en-US')}`;
}

/** Whole days from one "YYYY-MM-DD" to another; negative when it has passed. */
export const daysBetween = (from: string, to: string): number =>
  Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
