import { DatePipe, DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import {
  CreateSchoolPayload,
  CreateSchoolPlan,
  CreateSchoolStatus,
  SchoolDropdownOptions,
  SuperAdminService,
} from '@app/core/services/super-admin.service';
import { ToastService } from '@app/core/services/toast.service';
import { schoolNameSlug } from '@app/core/utils/school-route.util';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import { generatePassword, passwordStrength } from '@app/shared/utlis/password.util';

/** The student limit follows from the plan. */
type FormField = Exclude<keyof CreateSchoolPayload, 'student_limit'>;

const SCHOOLS_PAGE = '/super-admin/schools';
const PHONE_PATTERN = /^[\d\s()-]{6,}$/;

@Component({
  selector: 'app-add-admin-school',
  standalone: true,
  imports: [DatePipe, DecimalPipe, NgTemplateOutlet, ReactiveFormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './add-admin-school.html',
  styleUrl: './add-admin-school.scss',
})
export class AddAdminSchoolComponent {
  private readonly superAdminService = inject(SuperAdminService);
  private readonly toaster = inject(ToastService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly fb = inject(FormBuilder).nonNullable;

  readonly schoolsPage = SCHOOLS_PAGE;
  readonly optionLabel = optionLabel;

  readonly form = this.fb.group({
    school_name: ['', Validators.required],
    city: ['', Validators.required],
    school_address: ['', Validators.required],
    phone: ['', [Validators.required, Validators.pattern(PHONE_PATTERN)]],
    status: this.fb.control<CreateSchoolStatus | ''>('', Validators.required),
    plan: this.fb.control<CreateSchoolPlan | ''>('', Validators.required),
    billing_cycle: ['', Validators.required],
    start_date: [today(), Validators.required],
    owner_name: ['', Validators.required],
    owner_email: ['', [Validators.required, Validators.email]],
    owner_phone: ['', [Validators.required, Validators.pattern(PHONE_PATTERN)]],
    owner_password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(64)]],
  });

  /** The cards of the page and the fields each one needs. */
  readonly steps: { label: string; fields: FormField[] }[] = [
    {
      label: 'School Details',
      fields: ['school_name', 'city', 'school_address', 'phone', 'status'],
    },
    { label: 'Package', fields: ['plan', 'billing_cycle', 'start_date'] },
    {
      label: 'Owner Account',
      fields: ['owner_name', 'owner_email', 'owner_phone', 'owner_password'],
    },
  ];

  readonly options = signal<SchoolDropdownOptions | null>(null);
  readonly optionsError = signal('');
  readonly isSubmitting = signal(false);
  readonly showPassword = signal(false);
  readonly duplicateEmailError = signal('');

  private readonly changes = toSignal(this.form.valueChanges);
  readonly value = computed(() => {
    this.changes();
    return this.form.getRawValue();
  });
  readonly progress = computed(() => {
    this.changes();
    const steps = this.steps.map(({ fields }) => ({
      total: fields.length,
      done: fields.filter((field) => this.form.controls[field].valid).length,
    }));
    const total = steps.reduce((sum, step) => sum + step.total, 0);
    const done = steps.reduce((sum, step) => sum + step.done, 0);
    return {
      total,
      done,
      percent: (done / total) * 100,
      completed: steps.map((step) => step.done === step.total),
      /** The first card that still needs something. */
      current: steps.findIndex((step) => step.done < step.total),
    };
  });
  readonly schoolId = computed(() => {
    const name = this.value().school_name.trim();
    return name ? schoolNameSlug(name) : '';
  });
  readonly selectedPlan = computed(() =>
    this.options()?.plans.find(({ value }) => value === this.value().plan),
  );
  readonly passwordStrength = computed(() => passwordStrength(this.value().owner_password));

  constructor() {
    this.loadSchoolOptions();
    this.form.controls.owner_email.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.duplicateEmailError.set(''));
  }

  loadSchoolOptions(): void {
    this.optionsError.set('');
    this.superAdminService
      .getSchoolDropdownOptions()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
          if (!data.statuses.length || !data.plans.length || !data.billing_cycles.length) {
            this.optionsError.set('School options are currently unavailable.');
            return;
          }
          this.options.set(data);
          this.form.controls.status.setValue(
            data.statuses.includes('pending') ? 'pending' : data.statuses[0],
          );
        },
        error: (error: unknown) => this.optionsError.set(getHttpErrorMessage(error)),
      });
  }

  isInvalid(name: string): boolean {
    const control = this.form.get(name);
    return !!control && control.invalid && (control.dirty || control.touched);
  }

  generatePassword(): void {
    this.form.controls.owner_password.setValue(generatePassword());
    this.showPassword.set(true);
  }

  onSubmit(): void {
    if (this.isSubmitting()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      // The button can be far away from the field that needs attention.
      this.host.nativeElement.querySelector<HTMLElement>('input.ng-invalid')?.focus();
      return;
    }

    this.isSubmitting.set(true);
    this.duplicateEmailError.set('');
    const payload = {
      ...this.form.getRawValue(),
      student_limit: this.selectedPlan()?.student_limit ?? null,
    } as CreateSchoolPayload;

    // Not cancelled when the page is left: the school is created and the owner gets the email.
    this.superAdminService
      .createSchool(payload)
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: () => {
          this.toaster.success('School added successfully.');
          if (!this.destroyRef.destroyed) void this.router.navigateByUrl(SCHOOLS_PAGE);
        },
        error: (error: HttpErrorResponse) => {
          // Every other error is shown by the error interceptor.
          if (error.status !== 409) return;
          this.duplicateEmailError.set(
            'This email is already registered to another school account.',
          );
          this.host.nativeElement.querySelector<HTMLElement>('#owner_email')?.focus();
        },
      });
  }
}

/** "free_trial" → "Free Trial" */
function optionLabel(value: string): string {
  return value
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

function today(): string {
  return new Date().toLocaleDateString('en-CA'); // yyyy-MM-dd in local time
}
