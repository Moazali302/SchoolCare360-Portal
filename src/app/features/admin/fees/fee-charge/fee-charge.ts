import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, finalize, map, of, startWith, switchMap } from 'rxjs';
import {
  CreateFeeChargePayload,
  FEE_AMOUNT_MAX,
  FEE_CHARGE_KIND_LABELS,
  FEE_CHARGE_REASON_MAX_LENGTH,
  FEE_CHARGE_TITLE_MAX_LENGTH,
  FeeChargeKind,
  FeeChargeScope,
} from '@app/core/models/fee.model';
import { AdminFeesService } from '@app/core/services/admin-fees.service';
import { AdminStudentsService } from '@app/core/services/admin-students.service';
import {
  SegmentOption,
  SegmentedControlComponent,
} from '@app/shared/components/segmented-control/segmented-control';
import { formatPkr, isMoneyAmount } from '@app/shared/utlis/money.util';
import { FeeOption, billableMonths, loadClassOptions, monthName } from '../fees.util';

/** Adds an extra charge or a fine to the bill of one student, a class or everyone. */
@Component({
  selector: 'app-fee-charge',
  imports: [FormsModule, RouterLink, SegmentedControlComponent],
  templateUrl: './fee-charge.html',
  styleUrl: './fee-charge.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FeeChargeComponent {
  private readonly feesService = inject(AdminFeesService);
  private readonly studentsService = inject(AdminStudentsService);
  private readonly destroyRef = inject(DestroyRef);
  /** A fee account links here with its student, class and month. */
  private readonly linked = inject(ActivatedRoute).snapshot.queryParamMap;

  readonly titleMaxLength = FEE_CHARGE_TITLE_MAX_LENGTH;
  readonly reasonMaxLength = FEE_CHARGE_REASON_MAX_LENGTH;
  readonly kindLabels = FEE_CHARGE_KIND_LABELS;
  readonly kinds: SegmentOption<FeeChargeKind>[] = [
    { value: 'extra', label: FEE_CHARGE_KIND_LABELS.extra },
    { value: 'fine', label: FEE_CHARGE_KIND_LABELS.fine },
  ];
  readonly scopes: SegmentOption<FeeChargeScope>[] = [
    { value: 'student', label: 'One student' },
    { value: 'class', label: 'One class' },
    { value: 'school', label: 'Whole school' },
  ];
  readonly months = billableMonths();

  readonly kind = signal<FeeChargeKind>('extra');
  readonly scope = signal<FeeChargeScope>('student');
  readonly classId = signal(this.linked.get('class') ?? '');
  readonly studentId = signal(this.linked.get('student') ?? '');
  readonly title = signal('');
  readonly amount = signal<number | null>(null);
  readonly reason = signal('');
  readonly month = signal(
    this.months.find((month) => month === this.linked.get('month')) ?? this.months[1],
  );
  readonly isSaving = signal(false);

  readonly classes = toSignal(
    loadClassOptions(this.studentsService).pipe(catchError(() => of<FeeOption[]>([]))),
    { initialValue: [] },
  );
  /** Null while loading. */
  readonly students = toSignal(
    toObservable(computed(() => (this.scope() === 'student' ? this.classId() : ''))).pipe(
      switchMap((classId) => (classId ? this.loadStudents(classId) : of<FeeOption[]>([]))),
    ),
  );
  /** Bills the charge goes on in a class or the school; null while unknown. */
  private readonly billCount = toSignal(
    toObservable(
      computed(() => {
        const scope = this.scope();
        if (scope === 'student' || (scope === 'class' && !this.classId())) return null;
        return { month: this.month(), class_id: scope === 'class' ? this.classId() : '' };
      }),
    ).pipe(
      switchMap((query) =>
        query
          ? this.feesService.previewVouchers({ ...query, page: 1, limit: 1 }).pipe(
              map(({ data }): number | null => data.total),
              startWith(null),
              catchError(() => of(null)),
            )
          : of(null),
      ),
    ),
    { initialValue: null },
  );

  readonly studentCount = computed(() =>
    this.scope() === 'student' ? (this.studentId() ? 1 : null) : this.billCount(),
  );
  readonly sum = computed(() => {
    const amount = this.amount();
    const count = this.studentCount();
    return isMoneyAmount(amount) && count !== null ? amount * count : null;
  });
  /** What still has to be filled in; empty when the charge can be added. */
  readonly problem = computed(() => {
    const amount = this.amount();
    if (this.scope() !== 'school' && !this.classId()) return 'Choose a class.';
    if (this.scope() === 'student' && !this.studentId()) return 'Choose a student.';
    if (!this.title().trim()) return 'Enter the name on the bill.';
    if (!isMoneyAmount(amount) || amount > FEE_AMOUNT_MAX) {
      return 'Enter the amount, with no more than 2 decimal places.';
    }
    if (!this.reason().trim()) return 'Enter a reason for the student.';
    if (this.studentCount() === 0) return 'There is no open bill to add this to.';
    return '';
  });
  private readonly payload = computed((): CreateFeeChargePayload => ({
    kind: this.kind(),
    scope: this.scope(),
    ...(this.scope() === 'student' ? { student_id: this.studentId() } : {}),
    ...(this.scope() === 'class' ? { class_id: this.classId() } : {}),
    title: this.title().trim(),
    reason: this.reason().trim(),
    amount: this.amount() ?? 0,
    month: this.month(),
  }));
  /** The charge just added; any change to the form starts a new one. */
  readonly added = linkedSignal<CreateFeeChargePayload, { id: number; students: number } | null>({
    source: this.payload,
    computation: () => null,
  });

  protected readonly formatPkr = formatPkr;
  protected readonly monthName = monthName;

  changeClass(classId: string): void {
    this.classId.set(classId);
    this.studentId.set('');
  }

  add(): void {
    if (this.problem() || this.isSaving() || this.added()) return;
    this.isSaving.set(true);
    this.feesService
      .createCharge(this.payload())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      // The error interceptor already shows the message.
      .subscribe({ next: ({ data }) => this.added.set(data), error: () => undefined });
  }

  undo(): void {
    const charge = this.added();
    if (!charge || this.isSaving()) return;
    this.isSaving.set(true);
    this.feesService
      .deleteCharge(charge.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({ next: () => this.added.set(null), error: () => undefined });
  }

  private loadStudents(classId: string) {
    return this.studentsService
      .getAllMatchingStudents({
        search: '',
        status: 'active',
        class_id: classId,
        sortBy: 'name',
        sortOrder: 'ASC',
      })
      .pipe(
        map((students) =>
          students.map(({ id, name, student_name, roll_no }) => ({
            id: String(id),
            label: `${name ?? student_name ?? 'Student'}${roll_no ? ` (roll ${roll_no})` : ''}`,
          })),
        ),
        startWith(undefined),
        catchError(() => of<FeeOption[]>([])),
      );
  }
}
