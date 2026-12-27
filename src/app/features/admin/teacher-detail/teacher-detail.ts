import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { formatDate, formatNumber } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { AdminTeachersService } from '@app/core/services/admin-teachers.service';
import { ToastService } from '@app/core/services/toast.service';
import { TEACHER_DAY_LABELS, TeacherDayStatus } from '@app/core/models/teacher-attendance.model';
import {
  TEACHER_RANK_OPTIONS,
  TeacherDetail,
  UpdateTeacherPayload,
} from '@app/core/models/teacher.model';
import { ConfirmDialogComponent } from '@app/shared/components/confirm-dialog/confirm-dialog';
import { SidenavComponent } from '@app/shared/components/sidenav.component/sidenav';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  generatePassword,
} from '@app/shared/utlis/password.util';
import { initials } from '@app/features/teacher/pages/attendance/teacher-attendance.utils';
import { AddTeacherComponent } from '../add-teacher/add-teacher';
import { classLabel, formatDays, formatTime } from '../schedules/schedule.utils';

type Tone = 'green' | 'yellow' | 'red' | 'blue';

interface DetailField {
  label: string;
  value: string | null | undefined;
  isWide?: boolean;
  /** Shows the value as a badge. */
  tone?: Tone;
  hint?: string;
}

interface DetailSection {
  title: string;
  subtitle: string;
  icon: string;
  fields: DetailField[];
}

const TODAY_TONES: Record<TeacherDayStatus, Tone> = {
  on_time: 'green',
  late: 'yellow',
  flagged: 'yellow',
  absent: 'red',
  on_leave: 'yellow',
  not_marked: 'blue',
};

@Component({
  selector: 'app-teacher-detail',
  standalone: true,
  imports: [FormsModule, RouterLink, ConfirmDialogComponent, SidenavComponent, AddTeacherComponent],
  templateUrl: './teacher-detail.html',
  styleUrl: './teacher-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeacherDetailComponent {
  private readonly teachersService = inject(AdminTeachersService);
  private readonly toaster = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly teacherId = Number(inject(ActivatedRoute).snapshot.paramMap.get('teacherId'));
  readonly teacher = signal<TeacherDetail | null>(null);
  readonly errorMessage = signal('');

  readonly isEditing = signal(false);
  readonly openDialog = signal<'deactivate' | 'password' | null>(null);
  readonly isSaving = signal(false);
  readonly newPassword = signal('');
  readonly passwordMaxLength = PASSWORD_MAX_LENGTH;
  readonly isPasswordValid = computed(
    () =>
      this.newPassword().length >= PASSWORD_MIN_LENGTH &&
      this.newPassword().length <= PASSWORD_MAX_LENGTH,
  );

  readonly view = computed(() => {
    const teacher = this.teacher();
    return teacher && toView(teacher);
  });

  constructor() {
    this.loadTeacher();
  }

  loadTeacher(): void {
    this.errorMessage.set('');
    this.teachersService
      .getTeacherDetail(this.teacherId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => this.teacher.set(data),
        error: (error: unknown) =>
          this.errorMessage.set(getHttpErrorMessage(error, 'Unable to load this teacher.')),
      });
  }

  onSaved(): void {
    this.isEditing.set(false);
    this.loadTeacher();
  }

  /** Blocking the login is confirmed first, giving it back is not. */
  toggleActive(isActive: boolean): void {
    if (isActive) this.openDialog.set('deactivate');
    else this.setActive(true);
  }

  setActive(isActive: boolean): void {
    this.save({ is_active: isActive }, `Account ${isActive ? 'activated' : 'deactivated'}.`);
  }

  openPasswordDialog(): void {
    this.newPassword.set('');
    this.openDialog.set('password');
  }

  suggestPassword(): void {
    this.newPassword.set(generatePassword());
  }

  resetPassword(): void {
    if (this.isPasswordValid()) this.save({ password: this.newPassword() }, 'Password changed.');
  }

  private save(payload: UpdateTeacherPayload, message: string): void {
    if (this.isSaving()) return;
    this.isSaving.set(true);
    this.teachersService
      .updateTeacher(this.teacherId, payload)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: ({ data }) => {
          this.teacher.update((teacher) => teacher && { ...teacher, ...data });
          this.openDialog.set(null);
          this.toaster.success(message);
        },
        // The error interceptor shows the toast; the dialog stays open for another try.
        error: () => undefined,
      });
  }
}

function toView(teacher: TeacherDetail) {
  const isActive = teacher.account_status === 'active';
  const isOnLeave = teacher.status === 'on_leave';
  const rank = TEACHER_RANK_OPTIONS.find(({ value }) => value === teacher.rank)?.label ?? teacher.rank;
  const joined = teacher.joining_date && formatDate(teacher.joining_date, 'dd MMM yyyy', 'en-US');
  const years = teacher.experience_years;
  const experience = years == null ? null : `${years} ${years === 1 ? 'year' : 'years'}`;
  const salary =
    teacher.monthly_salary == null
      ? null
      : `PKR ${formatNumber(teacher.monthly_salary, 'en-US', '1.0-2')}`;
  const { today, month } = teacher.attendance;

  const facts: DetailField[] = [
    { label: 'Subject', value: teacher.subject },
    { label: 'Qualification', value: teacher.qualification },
    { label: 'Experience', value: experience },
    { label: 'Joined', value: joined },
  ];
  const sections: DetailSection[] = [
    {
      title: 'Login Account',
      subtitle: 'The teacher signs in to the portal with this email and password.',
      icon: 'setting',
      fields: [{ label: 'Email address', value: teacher.email, isWide: true }],
    },
    {
      title: 'Personal Details',
      subtitle: 'Basic information about the teacher.',
      icon: 'students',
      fields: [
        { label: 'Full name', value: teacher.teacher_name },
        { label: 'Phone number', value: teacher.phone },
        { label: 'Gender', value: teacher.gender && teacher.gender[0].toUpperCase() + teacher.gender.slice(1) },
        { label: 'CNIC', value: teacher.cnic },
        { label: 'Address', value: teacher.address, isWide: true },
      ],
    },
    {
      title: 'Professional Details',
      subtitle: 'Qualification and role at the school.',
      icon: 'exams',
      fields: [
        { label: 'Highest qualification', value: teacher.qualification },
        { label: 'Subject specialisation', value: teacher.specialty },
        { label: 'Joining date', value: joined },
        { label: 'Experience', value: experience },
        { label: 'Monthly salary', value: salary },
        { label: 'Role / rank', value: rank },
        {
          label: 'Status',
          value: isOnLeave ? 'On leave' : 'Active',
          tone: isOnLeave ? 'yellow' : 'green',
          hint: 'Teachers on leave cannot sign in',
          isWide: true,
        },
      ],
    },
  ];

  return {
    name: teacher.teacher_name,
    // "MuazAli" counts as two names.
    initials: initials(teacher.teacher_name.replace(/([a-z])([A-Z])/g, '$1 $2')),
    contact: [teacher.email, teacher.phone].filter(Boolean).join(' · '),
    rank,
    isActive,
    facts,
    sections,
    classes: teacher.assigned_classes.map((item) => ({
      key: `${item.class_id}-${item.subject}-${item.start_time}`,
      title: `${classLabel(item.class_name, item.section)} · ${item.subject}`,
      days: formatDays(item.days),
      time: formatTime(item.start_time),
    })),
    today: {
      label: today === 'not_marked' ? 'Not marked yet' : TEACHER_DAY_LABELS[today],
      tone: TODAY_TONES[today],
    },
    month: [
      { label: 'Present', value: month?.present },
      { label: 'Late', value: month?.late },
      { label: 'Leaves', value: month?.on_leave },
    ],
  };
}
