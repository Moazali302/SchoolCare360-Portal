import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PlanFeature } from '@app/core/models/plan.model';
import { LeaveSummary } from '@app/core/models/leave-request.model';
import { CurrentPlanService } from '@app/core/services/current-plan.service';
import { LeaveRequestsService } from '@app/core/services/leave-requests.service';
import { ToastService } from '@app/core/services/toast.service';
import { StudentLeaveReviewComponent } from '@app/features/student-leaves/student-leave-review';
import { PlanLockedComponent } from '@app/shared/components/plan-locked/plan-locked';
import { toDateKey } from '@app/shared/utlis/date.util';
import { ClassAttendanceComponent } from './class-attendance/class-attendance';
import { LeaveRequestsComponent } from './leave-requests/leave-requests';
import { StaffDayComponent } from './staff-day/staff-day';
import { AdminTeacherAttendanceComponent } from './teacher-attendance/teacher-attendance';

type AttendanceTab = 'classes' | 'teachers' | 'staff' | 'leaves' | 'student-leaves';

const TABS: {
  value: AttendanceTab;
  label: string;
  report?: string;
  subtitle: string;
  /** Left out for what every plan has. */
  feature?: PlanFeature;
}[] = [
  {
    value: 'classes',
    label: 'Class Attendance',
    report: 'Daily',
    subtitle: 'Class registers submitted by teachers. View or correct them here.',
  },
  {
    value: 'teachers',
    label: 'Teacher Attendance',
    report: 'Monthly',
    subtitle: 'See where teachers marked their attendance and decide on flagged check-ins.',
    feature: 'teacher_check_in',
  },
  {
    value: 'staff',
    label: 'Staff Attendance',
    subtitle: 'Accountant, guards and other staff without a login. The payroll counts what you mark.',
  },
  {
    value: 'leaves',
    label: 'Leave Requests',
    report: 'Leave',
    subtitle: 'Review teacher leave requests and decide.',
    feature: 'leaves',
  },
  {
    value: 'student-leaves',
    label: 'Student Leaves',
    subtitle: 'Leave requests from students. Their teachers can decide them too.',
    feature: 'leaves',
  },
];

const linkedTab = (tab: string | null): AttendanceTab =>
  TABS.find(({ value }) => value === tab)?.value ?? 'classes';

@Component({
  selector: 'app-admin-attendance',
  imports: [
    DatePipe,
    ClassAttendanceComponent,
    AdminTeacherAttendanceComponent,
    StaffDayComponent,
    LeaveRequestsComponent,
    StudentLeaveReviewComponent,
    PlanLockedComponent,
  ],
  templateUrl: './admin-attendance.html',
  styleUrl: './admin-attendance.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminAttendanceComponent {
  private readonly leaveService = inject(LeaveRequestsService);
  private readonly toaster = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly plan = inject(CurrentPlanService);

  readonly tabs = TABS;
  /** Notifications link to a tab with `?tab=`. */
  readonly activeTab = signal<AttendanceTab>(
    linkedTab(inject(ActivatedRoute).snapshot.queryParamMap.get('tab')),
  );
  readonly tab = computed(() => TABS.find(({ value }) => value === this.activeTab()) ?? TABS[0]);
  /** The feature the open tab is missing. */
  readonly lockedFeature = computed(() => {
    const { feature } = this.tab();
    return feature && !this.plan.isOpen(feature) ? feature : null;
  });
  readonly selectedDate = signal(new Date());
  /** Leave requests are not about one day. */
  readonly hasDate = computed(
    () => ['classes', 'teachers', 'staff'].includes(this.activeTab()) && !this.lockedFeature(),
  );
  readonly dateKey = computed(() => toDateKey(this.selectedDate()));
  /** Attendance cannot exist for a day that has not come yet. */
  readonly isLatestDate = computed(() => this.dateKey() >= toDateKey(new Date()));
  /** Null until loaded; the tab shows its pending count. */
  readonly leaveSummary = signal<LeaveSummary | null>(null);

  private readonly classAttendance = viewChild(ClassAttendanceComponent);
  private readonly teacherAttendance = viewChild(AdminTeacherAttendanceComponent);
  private readonly leaveRequests = viewChild(LeaveRequestsComponent);

  constructor() {
    if (this.plan.isOpen('leaves')) this.loadLeaveSummary();
  }

  loadLeaveSummary(): void {
    this.leaveService
      .getSummary()
      .pipe(takeUntilDestroyed(this.destroyRef))
      // The error interceptor already shows the message.
      .subscribe({ next: ({ data }) => this.leaveSummary.set(data), error: () => undefined });
  }

  changeDate(offset: number): void {
    const date = new Date(this.selectedDate());
    date.setDate(date.getDate() + offset);
    this.selectedDate.set(date);
  }

  exportReport(): void {
    switch (this.activeTab()) {
      case 'classes':
        return this.exportClasses();
      case 'teachers':
        return this.teacherAttendance()?.exportMonth();
      case 'leaves':
        return this.leaveRequests()?.exportRequests();
    }
  }

  private exportClasses(): void {
    try {
      this.classAttendance()?.exportReport();
      this.toaster.success('Attendance report downloaded successfully.');
    } catch {
      this.toaster.error('Unable to download the attendance report. Please try again.');
    }
  }
}
