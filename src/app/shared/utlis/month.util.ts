import { formatDate } from '@angular/common';
import { toDateKey } from './date.util';

/** "2026-11" → "November" */
export const monthName = (month: string): string => formatDate(`${month}-01`, 'MMMM', 'en-US');

/** "YYYY-MM" of the running month. */
export const currentMonth = (): string => toDateKey(new Date()).slice(0, 7);

/** "2026-12" plus 1 month → "2027-01" */
export function addMonths(month: string, months: number): string {
  const [year, monthNo] = month.split('-').map(Number);
  return toDateKey(new Date(year, monthNo - 1 + months, 1)).slice(0, 7);
}

export const isMonthValue = (value: string | null): value is string =>
  !!value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
