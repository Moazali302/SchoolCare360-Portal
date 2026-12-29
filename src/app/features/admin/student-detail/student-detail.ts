import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { DatePipe, NgTemplateOutlet, formatDate } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { map, of, switchMap } from 'rxjs';
import { FEE_STATUS_LABELS, FeeAccount, FeeStatus } from '@app/core/models/fee.model';
import { StudentDetail } from '@app/core/models/student.model';
import {
  PERFORMANCE_STATUS_LABELS,
  PerformanceStatus,
  STUDENT_STATUS_LABELS,
  StudentPerformanceDetail,
  StudentRecordStatus,
  StudentResult,
} from '@app/core/models/student-performance.model';
import { AdminFeesService } from '@app/core/services/admin-fees.service';
import { AdminStudentsService } from '@app/core/services/admin-students.service';
import { StudentPerformanceService } from '@app/core/services/student-performance.service';
import { formatRollNo, initials } from '@app/features/teacher/pages/attendance/teacher-attendance.utils';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import { formatPkr } from '@app/shared/utlis/money.util';
import { currentMonth } from '@app/shared/utlis/month.util';
import { DetailField, DetailSection, Tone } from '../detail-page.model';
import { classLabel } from '../schedules/schedule.utils';

/** The profile shows without waiting for these; each can fail on its own. */
type Loadable<T> = { state: 'loading' } | { state: 'error' } | { state: 'ready'; data: T };

const LOADING = { state: 'loading' } as const;
const FAILED = { state: 'error' } as const;
const BILLS_SHOWN = 4;

const STUDENT_STATUS_TONES: Record<StudentRecordStatus, Tone> = {
  Active: 'green',
  StruckOff: 'red',
  PassOut: 'blue',
};

const PERFORMANCE_TONES: Record<PerformanceStatus, Tone> = {
  excelling: 'green',
  on_track: 'blue',
  needs_attention: 'yellow',
  not_rated: 'blue',
};

const FEE_TONES: Record<FeeStatus, Tone> = {
  Paid: 'green',
  Partial: 'yellow',
  Pending: 'yellow',
  Overdue: 'red',
  Moved: 'blue',
};

/** Everything the school knows about one student; teachers have their own, shorter page. */
@Component({
  selector: 'app-student-detail',
  standalone: true,
  imports: [DatePipe, NgTemplateOutlet, RouterLink],
  templateUrl: './student-detail.html',
  styleUrl: './student-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudentDetailComponent {
  private readonly studentsService = inject(AdminStudentsService);
  private readonly performanceService = inject(StudentPerformanceService);
  private readonly feesService = inject(AdminFeesService);
  private readonly destroyRef = inject(DestroyRef);

  readonly studentId = inject(ActivatedRoute).snapshot.paramMap.get('studentId') ?? '';
  readonly student = signal<StudentDetail | null>(null);
  readonly errorMessage = signal('');
  readonly performance = signal<Loadable<StudentPerformanceDetail>>(LOADING);
  readonly fees = signal<Loadable<FeeAccount | null>>(LOADING);

  readonly performanceLabels = PERFORMANCE_STATUS_LABELS;
  readonly performanceTones = PERFORMANCE_TONES;

  readonly view = computed(() => {
    const student = this.student();
    return student && toView(student);
  });
  readonly bills = computed(() => {
    const fees = this.fees();
    return fees.state === 'ready' && fees.data ? toBills(fees.data) : [];
  });

  constructor() {
    this.loadStudent();
    this.loadPerformance();
  }

  loadStudent(): void {
    this.errorMessage.set('');
    this.studentsService
      .getStudent(this.studentId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
          this.student.set(data);
          this.loadFees();
        },
        error: (error: unknown) =>
          this.errorMessage.set(getHttpErrorMessage(error, 'Unable to load this student.')),
      });
  }

  loadPerformance(): void {
    this.performance.set(LOADING);
    this.performanceService
      .getStudent(this.studentId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => this.performance.set({ state: 'ready', data }),
        error: () => this.performance.set(FAILED),
      });
  }

  /** This month's bill is found by the student's unique code; its account has the earlier ones. */
  loadFees(): void {
    const student = this.student();
    if (!student) return;
    this.fees.set(LOADING);
    this.feesService
      .getFees({ month: currentMonth(), status: '', search: student.student_id, page: 1, limit: 1 })
      .pipe(
        map(({ data }) => data.items.find(({ studentId }) => studentId === student.id)),
        switchMap((fee) => (fee ? this.feesService.getAccount(fee.id) : of(null))),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (data) => this.fees.set({ state: 'ready', data }),
        error: () => this.fees.set(FAILED),
      });
  }

  resultOf({ isAbsent, marks, passMarks }: StudentResult): { label: string; tone: Tone } {
    if (isAbsent || marks === null) return { label: 'Absent', tone: 'yellow' };
    return marks >= passMarks ? { label: 'Pass', tone: 'green' } : { label: 'Fail', tone: 'red' };
  }
}

const longDate = (date: string | null): string | null =>
  date && formatDate(date, 'dd MMM yyyy', 'en-US');

function toView(student: StudentDetail) {
  const status = student.status as StudentRecordStatus;
  const statusLabel = STUDENT_STATUS_LABELS[status] ?? student.status;
  const statusTone = STUDENT_STATUS_TONES[status] ?? 'blue';
  const className = student.class && classLabel(student.class.name, student.class.section);
  const rollNo = student.roll_no && formatRollNo(student.roll_no);
  const admitted = longDate(student.admission_date);
  const payable = formatPkr(student.monthly_fee - student.discount);

  const facts: DetailField[] = [
    { label: 'Class', value: className },
    { label: 'Roll number', value: rollNo },
    { label: 'Admitted', value: admitted },
    { label: 'Monthly fee', value: payable },
  ];
  const sections: DetailSection[] = [
    {
      title: 'Login Account',
      subtitle: 'The student signs in to the portal with this email and password.',
      icon: 'setting',
      fields: [{ label: 'Email address', value: student.email || 'No login account', isWide: true }],
    },
    {
      title: 'Personal Details',
      subtitle: 'Basic information about the student.',
      icon: 'students',
      fields: [
        { label: 'Full name', value: student.name },
        { label: 'Gender', value: student.gender && student.gender[0].toUpperCase() + student.gender.slice(1) },
        { label: 'Date of birth', value: longDate(student.dob) },
        { label: 'CNIC / B-Form', value: student.cnic },
        { label: 'Address', value: student.address, isWide: true },
      ],
    },
    {
      title: 'Parent / Guardian',
      subtitle: 'Who the school contacts about the student.',
      icon: 'users',
      fields: [
        { label: 'Name', value: student.parent_name },
        { label: 'Phone number', value: student.parent_phone },
        { label: 'Email address', value: student.parent_email, isWide: true },
      ],
    },
    {
      title: 'Admission & Fee',
      subtitle: 'Class, admission and what the student pays every month.',
      icon: 'school',
      fields: [
        { label: 'Class', value: className },
        { label: 'Roll number', value: rollNo },
        { label: 'Admission date', value: admitted },
        {
          label: 'Status',
          value: statusLabel,
          tone: statusTone,
          hint: status !== 'Active' && student.email ? 'Cannot sign in' : '',
        },
        { label: 'Monthly fee', value: formatPkr(student.monthly_fee) },
        { label: 'Monthly discount', value: formatPkr(student.discount) },
        { label: 'Payable every month', value: payable, isWide: true },
      ],
    },
  ];

  return {
    name: student.name,
    initials: initials(student.name),
    contact: [student.email, student.parent_phone].filter(Boolean).join(' · '),
    status: { label: statusLabel, tone: statusTone },
    facts,
    sections,
  };
}

/** The current bill first, then the ones before it. */
function toBills({ fee, previous }: FeeAccount) {
  const current = {
    id: fee.id,
    month: fee.month ?? currentMonth(),
    total: fee.amountDue,
    paid: fee.amountPaid,
    status: fee.status,
  };
  return [current, ...previous].slice(0, BILLS_SHOWN).map(({ id, month, total, paid, status }) => ({
    id,
    month: formatDate(`${month}-01`, 'MMMM yyyy', 'en-US'),
    total: formatPkr(total),
    // An open balance that moved to a later bill is not owed on this one.
    note: status === 'Partial' || status === 'Overdue' ? `${formatPkr(total - paid)} left` : '',
    label: FEE_STATUS_LABELS[status],
    tone: FEE_TONES[status],
  }));
}
