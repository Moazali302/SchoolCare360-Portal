import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LEAVE_TYPE_LABELS, LeaveType } from '@app/core/models/leave-request.model';
import {
  STAFF_DAY_LABELS,
  StaffDayRow,
  StaffDayStatus,
} from '@app/core/models/staff-attendance.model';
import { StaffAttendanceService } from '@app/core/services/staff-attendance.service';
import { ToastService } from '@app/core/services/toast.service';
import { ConfirmDialogComponent } from '@app/shared/components/confirm-dialog/confirm-dialog';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { createAction } from '@app/shared/utlis/action.util';
import { loadable } from '@app/shared/utlis/loadable.util';

/** One day of the staff without a login: everybody is present until marked otherwise. */
@Component({
  selector: 'app-staff-day',
  imports: [FormsModule, RouterLink, ConfirmDialogComponent, LoadStateComponent],
  templateUrl: './staff-day.html',
  styleUrl: './staff-day.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StaffDayComponent {
  private readonly attendanceService = inject(StaffAttendanceService);
  private readonly toaster = inject(ToastService);

  /** "YYYY-MM-DD" */
  readonly date = input.required<string>();

  readonly statuses = Object.entries(STAFF_DAY_LABELS) as [StaffDayStatus, string][];
  readonly leaveLabels = LEAVE_TYPE_LABELS;
  readonly leaveTypes = Object.entries(LEAVE_TYPE_LABELS) as [LeaveType, string][];
  readonly day = loadable(
    () => this.attendanceService.getDay(this.date()),
    'Unable to load the staff attendance.',
  );
  /** Not the day before while the next is loading. */
  readonly current = computed(() => {
    const day = this.day.data();
    return day?.date === this.date() ? day : null;
  });
  readonly totals = computed(() => {
    const staff = this.current()?.staff ?? [];
    return this.statuses.map(([status, label]) => ({
      label,
      count: staff.filter((person) => person.status === status).length,
    }));
  });
  readonly saving = createAction();

  /** Whose leave is being entered. */
  readonly onLeave = signal<StaffDayRow | null>(null);
  readonly leaveType = signal<LeaveType>('casual');
  readonly fromDate = signal('');
  readonly toDate = signal('');
  /** Paid days of the chosen type that are left this year. */
  readonly paidLeft = computed(() => {
    const person = this.onLeave();
    const day = this.current();
    if (!person || !day) return 0;
    const type = this.leaveType();
    const before = person.leaveUsed[type] - (person.leaveType === type ? 1 : 0);
    return Math.max(0, day.paidLeave[type] - before);
  });
  readonly leaveProblem = computed(() => {
    if (!this.fromDate() || !this.toDate()) return 'Choose the days.';
    return this.toDate() < this.fromDate() ? 'The last day is before the first day.' : '';
  });

  mark(person: StaffDayRow, status: StaffDayStatus): void {
    if (status === 'leave') {
      this.leaveType.set(person.leaveType ?? 'casual');
      this.fromDate.set(this.date());
      this.toDate.set(this.date());
      this.onLeave.set(person);
      return;
    }
    if (status === person.status) return;
    const date = this.date();
    this.saving.run(
      this.attendanceService.mark({
        staffId: person.staffId,
        fromDate: date,
        toDate: date,
        status,
      }),
      (day) => this.day.set(day),
    );
  }

  saveLeave({ staffId, name }: StaffDayRow): void {
    if (this.leaveProblem()) return;
    this.saving.run(
      this.attendanceService.mark({
        staffId,
        fromDate: this.fromDate(),
        toDate: this.toDate(),
        status: 'leave',
        leaveType: this.leaveType(),
      }),
      () => {
        this.onLeave.set(null);
        this.toaster.success(`Leave of ${name} saved.`);
        // It may start on another day than the one on screen.
        this.day.load();
      },
    );
  }
}
