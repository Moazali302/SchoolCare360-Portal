import { Observable, map } from 'rxjs';
import { AdminStudentsService } from '@app/core/services/admin-students.service';
import { addMonths, currentMonth } from '@app/shared/utlis/month.util';
import { formatMonth } from '../admin-dashboard/dashboard-charts.util';
import { classLabel, naturalCompare } from '../schedules/schedule.utils';

export interface FeeOption {
  id: string;
  label: string;
}

/** "2026-11" → "November" */
export const monthName = (month: string): string => formatMonth(month, { month: 'long' });

/** "8-A" → "Class 8-A"; some schools already have the word in the name. */
export const classTitle = (name: string): string =>
  /^class\b/i.test(name) ? name : `Class ${name}`;

/** Charges and vouchers are for the running month or the one after it. */
export const billableMonths = (): string[] => [currentMonth(), addMonths(currentMonth(), 1)];

/** "Class 6-A" before "Class 10-A" */
export const loadClassOptions = (students: AdminStudentsService): Observable<FeeOption[]> =>
  students
    .getClassOptions()
    .pipe(
      map((classes) =>
        classes
          .map(({ id, name, section }) => ({ id, label: classTitle(classLabel(name, section)) }))
          .sort((a, b) => naturalCompare(a.label, b.label)),
      ),
    );
