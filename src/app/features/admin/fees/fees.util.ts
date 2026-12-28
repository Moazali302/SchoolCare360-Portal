import { Observable, map } from 'rxjs';
import { AdminStudentsService } from '@app/core/services/admin-students.service';
import { classTitle } from '@app/shared/utlis/class-title.util';
import { addMonths, currentMonth } from '@app/shared/utlis/month.util';
import { classLabel, naturalCompare } from '../schedules/schedule.utils';

export interface FeeOption {
  id: string;
  label: string;
}

export { classTitle } from '@app/shared/utlis/class-title.util';
export { monthName } from '@app/shared/utlis/month.util';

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
