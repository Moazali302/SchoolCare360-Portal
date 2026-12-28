import { AbstractControl, ValidationErrors } from '@angular/forms';
import { LEAVE_MAX_BACKDATE_DAYS } from '@app/core/models/leave-request.model';
import { toDateKey } from './date.util';

/** Marks a form with `fromDate` and `toDate` whose dates are the wrong way round. */
export const leaveDatesInOrder = (group: AbstractControl): ValidationErrors | null => {
  const { fromDate, toDate } = group.value;
  return fromDate && toDate && toDate < fromDate ? { dateOrder: true } : null;
};

/** The first day the API still accepts a leave for. */
export const earliestLeaveDate = (): string => {
  const date = new Date();
  date.setDate(date.getDate() - LEAVE_MAX_BACKDATE_DAYS);
  return toDateKey(date);
};
