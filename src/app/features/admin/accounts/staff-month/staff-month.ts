import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { LEAVE_TYPE_LABELS, LeaveType } from '@app/core/models/leave-request.model';
import { STAFF_DAY_LABELS } from '@app/core/models/staff-attendance.model';
import { StaffAttendanceService } from '@app/core/services/staff-attendance.service';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { createAction } from '@app/shared/utlis/action.util';
import { loadable } from '@app/shared/utlis/loadable.util';
import { currentMonth, isMonthValue } from '@app/shared/utlis/month.util';

/** The absences and leave of one person without a login: why a salary was cut. */
@Component({
  selector: 'app-staff-month',
  imports: [DatePipe, RouterLink, LoadStateComponent],
  templateUrl: './staff-month.html',
  styleUrl: './staff-month.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StaffMonthComponent {
  private readonly attendanceService = inject(StaffAttendanceService);

  readonly staffId = input.required<number>();
  readonly month = signal(currentMonth());
  readonly attendance = loadable(
    () => this.attendanceService.getMonth(this.staffId(), this.month()),
    'Unable to load the attendance.',
  );
  readonly removing = createAction();
  readonly statusLabels = STAFF_DAY_LABELS;
  readonly leaveLabels = LEAVE_TYPE_LABELS;
  readonly leaveTypes = Object.entries(LEAVE_TYPE_LABELS) as [LeaveType, string][];

  openMonth(month: string): void {
    if (isMonthValue(month)) this.month.set(month);
  }

  /** Back to present; also takes a planned leave back. */
  remove(date: string): void {
    this.removing.run(
      this.attendanceService.mark({
        staffId: this.staffId(),
        fromDate: date,
        toDate: date,
        status: 'present',
      }),
      () => this.attendance.load(),
    );
  }
}
