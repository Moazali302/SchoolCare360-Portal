import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { StaffMember } from '@app/core/models/account.model';
import { StaffService } from '@app/core/services/staff.service';
import { ToastService } from '@app/core/services/toast.service';
import { isPakistanMobile, toInternationalPhone } from '@app/core/utils/pakistan-phone.util';
import { createAction } from '@app/shared/utlis/action.util';
import { formatPkr, isMoneyAmount } from '@app/shared/utlis/money.util';
import { addMonths, currentMonth } from '@app/shared/utlis/month.util';

interface AllowanceLine {
  label: string;
  amount: number | null;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DESIGNATIONS = [
  'Accountant',
  'Clerk',
  'Receptionist',
  'Security Guard',
  'Driver',
  'Peon',
  'Cleaner',
  'Cook',
];

/** Adds someone to the staff, or edits them when the route has an `id`. */
@Component({
  selector: 'app-staff-form',
  imports: [FormsModule, RouterLink],
  templateUrl: './staff-form.html',
  styleUrl: './staff-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StaffFormComponent {
  private readonly staffService = inject(StaffService);
  private readonly toaster = inject(ToastService);
  private readonly router = inject(Router);

  /** Null while adding. */
  readonly staffId = Number(inject(ActivatedRoute).snapshot.paramMap.get('id')) || null;
  readonly backLink = this.staffId ? ['/admin/staff', this.staffId] : ['/admin/staff'];
  readonly designations = DESIGNATIONS;
  /** What is saved now; null while adding or loading. */
  readonly saved = signal<StaffMember | null>(null);
  readonly teacherId = computed(() => this.saved()?.teacherId ?? null);

  readonly name = signal('');
  readonly designation = signal('');
  readonly phone = signal('');
  readonly email = signal('');
  readonly cnic = signal('');
  readonly joiningDate = signal('');
  readonly leftOn = signal('');
  readonly salary = signal<number | null>(null);
  readonly salaryFromMonth = signal(currentMonth());
  readonly allowances = signal<AllowanceLine[]>([]);
  readonly bankName = signal('');
  readonly accountTitle = signal('');
  readonly accountNumber = signal('');
  readonly loading = createAction();
  readonly saving = createAction();

  /** A raise in the next month is the usual case, so a month can be chosen. */
  readonly isSalaryChanged = computed(() => {
    const saved = this.saved();
    return !!saved && this.salary() !== (saved.monthlySalary || null);
  });
  readonly latestMonth = addMonths(currentMonth(), 12);

  /** What still has to be corrected; empty when it can be saved. */
  readonly problem = computed(() => {
    if (!this.teacherId()) {
      if (this.name().trim().length < 2) return 'Enter the name.';
      if (this.designation().trim().length < 2) return 'Enter the job, such as Accountant.';
      if (this.phone() && !isPakistanMobile(this.phone())) {
        return 'Enter a mobile number, such as 0300-1234567.';
      }
      if (this.email() && !EMAIL.test(this.email().trim())) return 'Check the email address.';
      if (this.cnic() && !/^\d{5}-?\d{7}-?\d$/.test(this.cnic().trim())) {
        return 'A CNIC has 13 digits, such as 35202-1234567-1.';
      }
    }
    if (!isMoneyAmount(this.salary())) return 'Enter the monthly salary.';
    if (this.allowances().some((line) => line.label.trim().length < 2)) {
      return 'Enter a name for every allowance.';
    }
    if (this.allowances().some((line) => !isMoneyAmount(line.amount))) {
      return 'Enter an amount for every allowance.';
    }
    if (this.accountNumber() && !/^[A-Za-z0-9 -]{5,34}$/.test(this.accountNumber().trim())) {
      return 'Check the account number.';
    }
    return '';
  });

  protected readonly formatPkr = formatPkr;

  constructor() {
    if (this.staffId) {
      this.loading.run(this.staffService.get(this.staffId), (staff) => this.fill(staff));
    }
  }

  addAllowance(): void {
    this.allowances.update((lines) => [...lines, { label: '', amount: null }]);
  }

  changeAllowance(index: number, change: Partial<AllowanceLine>): void {
    this.allowances.update((lines) =>
      lines.map((line, i) => (i === index ? { ...line, ...change } : line)),
    );
  }

  removeAllowance(index: number): void {
    this.allowances.update((lines) => lines.filter((_, i) => i !== index));
  }

  save(): void {
    const salary = this.salary();
    if (this.problem() || salary === null || this.loading.isBusy()) return;
    const cnic = this.cnic().replace(/\D/g, '');
    const identity = this.teacherId()
      ? { name: this.name(), designation: this.designation() }
      : {
          name: this.name().trim(),
          designation: this.designation().trim(),
          phone: this.phone() ? toInternationalPhone(this.phone()) : undefined,
          email: this.email().trim() || undefined,
          cnic: cnic ? `${cnic.slice(0, 5)}-${cnic.slice(5, 12)}-${cnic.slice(12)}` : undefined,
          joiningDate: this.joiningDate() || undefined,
        };
    const payload = {
      ...identity,
      leftOn: this.leftOn() || undefined,
      monthlySalary: salary,
      salaryFromMonth: this.isSalaryChanged() ? this.salaryFromMonth() || undefined : undefined,
      allowances: this.allowances().map(({ label, amount }) => ({
        label: label.trim(),
        amount: amount ?? 0,
      })),
      bankName: this.bankName().trim() || undefined,
      accountTitle: this.accountTitle().trim() || undefined,
      accountNumber: this.accountNumber().trim() || undefined,
    };
    this.saving.run(
      this.staffId
        ? this.staffService.update(this.staffId, payload)
        : this.staffService.create(payload),
      ({ id }) => {
        this.toaster.success('Staff member saved.');
        void this.router.navigate(['/admin/staff', id]);
      },
    );
  }

  private fill(staff: StaffMember): void {
    this.saved.set(staff);
    this.name.set(staff.name);
    this.designation.set(staff.designation);
    this.phone.set(staff.phone ?? '');
    this.email.set(staff.email ?? '');
    this.cnic.set(staff.cnic ?? '');
    this.joiningDate.set(staff.joiningDate ?? '');
    this.leftOn.set(staff.leftOn ?? '');
    this.salary.set(staff.monthlySalary || null);
    this.allowances.set(staff.allowances);
    this.bankName.set(staff.bankName ?? '');
    this.accountTitle.set(staff.accountTitle ?? '');
    this.accountNumber.set(staff.accountNumber ?? '');
  }
}
