import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { Subscription, finalize } from 'rxjs';
import { CurrentPlanService } from '@app/core/services/current-plan.service';
import { StudentAttendanceService } from '@app/core/services/student-attendance.service';
import { ToastService } from '@app/core/services/toast.service';
import {
  ATTENDANCE_REMARK_MAX_LENGTH,
  ATTENDANCE_STATUSES,
  AttendanceRegister,
  AttendanceRegisterDetail,
  AttendanceStatus,
  AttendanceStudent,
  SubmittedRegister,
  toAttendanceEntries,
} from '@app/core/models/student-attendance.model';
import { classLabel } from '@app/features/admin/schedules/schedule.utils';
import { toDateKey } from '@app/shared/utlis/date.util';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import { MyAttendanceComponent } from '../my-attendance/my-attendance.component';
import { SubmittedRegistersComponent } from './submitted-registers/submitted-registers.component';
import {
  buildClassOptions,
  buildPeriodOptions,
  formatRollNo,
  initials,
  pickDefaultRegister,
} from './teacher-attendance.utils';

type AttendanceTab = 'register' | 'submitted' | 'mine';

@Component({
  selector: 'app-teacher-attendance',
  standalone: true,
  imports: [DatePipe, FormsModule, MyAttendanceComponent, SubmittedRegistersComponent],
  templateUrl: './teacher-attendance.component.html',
  styleUrl: './teacher-attendance.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeacherAttendanceComponent {
  private readonly attendanceService = inject(StudentAttendanceService);
  private readonly toaster = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly statuses = ATTENDANCE_STATUSES;
  readonly remarkMaxLength = ATTENDANCE_REMARK_MAX_LENGTH;
  readonly today = toDateKey(new Date());
  readonly initials = initials;
  readonly formatRollNo = formatRollNo;

  readonly tabs: { value: AttendanceTab; label: string }[] = [
    { value: 'register', label: 'Class Register' },
    { value: 'submitted', label: 'Submitted Registers' },
    ...(inject(CurrentPlanService).isOpen('teacher_check_in')
      ? [{ value: 'mine' as const, label: 'My Attendance' }]
      : []),
  ];
  private readonly queryParams = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });
  /** Kept in the URL, so other screens can link to "My Attendance". */
  readonly activeTab = computed<AttendanceTab>(() => {
    const tab = this.queryParams().get('tab');
    return this.tabs.find(({ value }) => value === tab)?.value ?? 'register';
  });
  readonly date = signal(this.today);
  /** "Open register" on the Classes page links here with a classId. */
  readonly classId = signal(this.route.snapshot.queryParamMap.get('classId') ?? '');
  readonly startTime = signal('');

  /** The teacher's periods on the selected date. */
  private readonly registers = signal<AttendanceRegister[]>([]);
  readonly register = signal<AttendanceRegisterDetail | null>(null);
  /** Editable copy of the register's students. */
  readonly students = signal<AttendanceStudent[]>([]);

  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly isDirty = signal(false);
  readonly loadError = signal('');
  readonly saveError = signal('');

  readonly classOptions = computed(() => buildClassOptions(this.registers()));
  readonly periodOptions = computed(() =>
    buildPeriodOptions(this.registers()).filter(({ classId }) => classId === this.classId()),
  );
  readonly title = computed(() => {
    const register = this.register();
    return register ? classLabel(register.className, register.section) : '';
  });
  /** The backend accepts a register once; after that only the admin can change it. */
  readonly isSubmitted = computed(() => !!this.register()?.registerId);
  readonly counts = computed(() =>
    ATTENDANCE_STATUSES.map(({ value, label }) => ({
      value,
      label,
      count: this.students().filter(({ status }) => status === value).length,
    })),
  );
  readonly unmarkedCount = computed(() => this.students().filter(({ status }) => !status).length);
  readonly canSubmit = computed(
    () =>
      !this.isSubmitted() &&
      this.isDirty() &&
      !this.isSaving() &&
      this.students().length > 0 &&
      this.unmarkedCount() === 0,
  );
  readonly emptyMessage = computed(() => {
    if (!this.registers().length) return 'You have no periods on this date.';
    return 'This class has no period on this date. Choose another class or date.';
  });

  private request?: Subscription;

  constructor() {
    this.loadRegisters();
  }

  openTab(tab: AttendanceTab): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  onDateChange(date: string): void {
    if (!date || date > this.today) return;
    this.date.set(date);
    this.loadRegisters();
  }

  onClassChange(classId: string): void {
    this.classId.set(classId);
    this.selectDefaultPeriod();
  }

  onPeriodChange(startTime: string): void {
    this.startTime.set(startTime);
    this.loadRegister();
  }

  /** "View detail" in the submitted registers grid. */
  viewSubmitted({ date, classId, startTime }: SubmittedRegister): void {
    if (this.isDirty()) {
      this.toaster.warning('Submit or cancel your unsaved register first.');
      return;
    }
    this.date.set(date);
    this.classId.set(classId);
    this.openTab('register');
    this.loadRegisters(startTime);
  }

  /** Opens the period at `startTime` when given, otherwise the most useful one. */
  loadRegisters(startTime?: string): void {
    this.request?.unsubscribe();
    this.registers.set([]);
    this.showRegister(null);
    this.loadError.set('');
    this.isLoading.set(true);

    this.request = this.attendanceService
      .getAttendanceRegisters(this.date())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
          this.registers.set(data.items);
          if (startTime) this.onPeriodChange(startTime);
          else this.selectDefaultPeriod();
        },
        error: (error: unknown) => this.failLoading(error),
      });
  }

  setStatus(studentId: string, status: AttendanceStatus): void {
    this.updateStudents((student) => (student.studentId === studentId ? { ...student, status } : student));
  }

  setRemark(studentId: string, remark: string): void {
    this.updateStudents((student) => (student.studentId === studentId ? { ...student, remark } : student));
  }

  markAllPresent(): void {
    this.updateStudents((student) => ({ ...student, status: 'present' }));
  }

  cancel(): void {
    this.showRegister(this.register());
  }

  submit(): void {
    if (!this.canSubmit()) return;
    this.isSaving.set(true);
    this.saveError.set('');

    this.attendanceService
      .submitAttendanceRegister({
        classId: this.classId(),
        date: this.date(),
        startTime: this.startTime(),
        entries: toAttendanceEntries(this.students()),
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: ({ data }) => {
          this.showRegister(data);
          this.registers.update((registers) =>
            registers.map((item) =>
              item.classId === data.classId && item.startTime === data.startTime ? data : item,
            ),
          );
          this.toaster.success(`Attendance for ${this.title()} submitted.`);
          this.openTab('submitted');
        },
        error: (error: unknown) =>
          this.saveError.set(getHttpErrorMessage(error, 'Unable to submit attendance. Please try again.')),
      });
  }

  /** Keeps a chosen class even when it has no period, so marks never go to a different class. */
  private selectDefaultPeriod(): void {
    const candidates = this.registers().filter(({ classId }) => !this.classId() || classId === this.classId());
    const now = new Date();
    const minutesNow = this.date() === toDateKey(now) ? now.getHours() * 60 + now.getMinutes() : null;
    const selected = pickDefaultRegister(candidates, minutesNow);

    if (!selected) {
      this.request?.unsubscribe();
      this.startTime.set('');
      this.showRegister(null);
      this.isLoading.set(false);
      return;
    }

    this.classId.set(selected.classId);
    this.startTime.set(selected.startTime);
    this.loadRegister();
  }

  private loadRegister(): void {
    this.request?.unsubscribe();
    this.showRegister(null);
    this.loadError.set('');
    this.isLoading.set(true);

    this.request = this.attendanceService
      .getAttendanceRegister({ classId: this.classId(), date: this.date(), startTime: this.startTime() })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
          this.showRegister(data);
          this.isLoading.set(false);
        },
        error: (error: unknown) => this.failLoading(error),
      });
  }

  private showRegister(register: AttendanceRegisterDetail | null): void {
    this.register.set(register);
    this.students.set(register?.students ?? []);
    this.isDirty.set(false);
    this.saveError.set('');
  }

  private updateStudents(change: (student: AttendanceStudent) => AttendanceStudent): void {
    this.students.update((students) => students.map(change));
    this.isDirty.set(true);
  }

  private failLoading(error: unknown): void {
    this.isLoading.set(false);
    this.loadError.set(getHttpErrorMessage(error, 'Unable to load attendance.'));
  }
}
