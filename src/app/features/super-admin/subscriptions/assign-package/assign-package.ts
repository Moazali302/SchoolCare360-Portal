import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  EventEmitter,
  Input,
  OnInit,
  Output,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  AssignPackagePayload,
  BILLING_CYCLE_OPTIONS,
  SUBSCRIPTION_PLAN_OPTIONS,
  SubscriptionListItem,
} from '@app/core/models/subscription.model';
import { SubscriptionsService } from '@app/core/services/subscriptions.service';
import {
  SchoolDropdownOptions,
  SchoolListItem,
  SuperAdminService,
} from '@app/core/services/super-admin.service';
import { ToastService } from '@app/core/services/toast.service';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';

@Component({
  selector: 'app-assign-package',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './assign-package.html',
  styleUrl: './assign-package.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AssignPackageComponent implements OnInit {
  /** When set, the school is fixed and its current plan is pre-selected ("change package"). */
  @Input() subscription: SubscriptionListItem | null = null;

  @Output() closeClicked = new EventEmitter<void>();
  @Output() saved = new EventEmitter<void>();

  readonly planOptions = SUBSCRIPTION_PLAN_OPTIONS;
  readonly cycleOptions = BILLING_CYCLE_OPTIONS;
  /** Prices and student limits of the backend; null until loaded. */
  private readonly prices = signal<SchoolDropdownOptions['plans'] | null>(null);
  readonly pricesError = signal('');
  schools: SchoolListItem[] = [];
  schoolsLoading = false;
  schoolsError = '';
  isSubmitting = false;
  private schoolsLoaded = false;

  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = new FormBuilder();

  readonly form = this.fb.nonNullable.group({
    school_id: [0, [Validators.required, Validators.min(1)]],
    plan: [SUBSCRIPTION_PLAN_OPTIONS[0].value, [Validators.required]],
    billing_cycle: [BILLING_CYCLE_OPTIONS[0].value, [Validators.required]],
  });

  constructor(
    private readonly subscriptionsService: SubscriptionsService,
    private readonly superAdminService: SuperAdminService,
    private readonly toaster: ToastService,
    private readonly cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadPrices();
    if (this.subscription) {
      this.form.patchValue({
        school_id: this.subscription.school_id,
        plan: this.subscription.plan === 'free_trial' ? SUBSCRIPTION_PLAN_OPTIONS[0].value : this.subscription.plan,
        billing_cycle: this.subscription.billing_cycle,
      });
      this.form.controls.school_id.disable();
    }
  }

  loadPrices(): void {
    this.pricesError.set('');
    this.superAdminService
      .getSchoolDropdownOptions()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => this.prices.set(data.plans),
        error: (error: unknown) => this.pricesError.set(getHttpErrorMessage(error)),
      });
  }

  loadSchools(): void {
    if (this.schoolsLoaded || this.schoolsLoading || this.subscription) {
      return;
    }

    this.schoolsLoading = true;
    this.schoolsError = '';
    this.superAdminService.getAllSchools().subscribe({
      next: (response) => {
        this.schools = response.data;
        this.schoolsLoaded = true;
        this.schoolsLoading = false;
        this.cdr.markForCheck();
      },
      error: (error) => {
        this.schoolsLoading = false;
        this.schoolsError = getHttpErrorMessage(error);
        this.cdr.markForCheck();
      },
    });
  }

  get heading(): string {
    return this.subscription ? 'Change Package' : 'Assign Package';
  }

  get subtitle(): string {
    return this.subscription
      ? `Update the plan for ${this.subscription.school_name}`
      : 'Pick a school and the plan it should be billed on';
  }

  /** What the selected plan costs and allows; null until the prices are loaded. */
  get selected(): { amount: number; studentLimit: number | null } | null {
    const { plan, billing_cycle } = this.form.getRawValue();
    const value = plan === 'advanced' ? 'advance' : plan;
    const price = this.prices()?.find((item) => item.value === value);
    if (!price) return null;
    return {
      amount: billing_cycle === 'annual' ? price.yearly_amount : price.monthly_amount,
      studentLimit: price.student_limit,
    };
  }

  isInvalid(controlName: 'school_id' | 'plan' | 'billing_cycle'): boolean {
    const control = this.form.controls[controlName];
    return control.invalid && (control.dirty || control.touched);
  }

  onClose(): void {
    this.closeClicked.emit();
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const payload: AssignPackagePayload = {
      school_id: Number(raw.school_id),
      plan: raw.plan,
      billing_cycle: raw.billing_cycle,
    };

    this.isSubmitting = true;
    this.subscriptionsService.assignPackage(payload).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.toaster.success('Package updated successfully');
        this.saved.emit();
      },
      error: (err) => {
        this.isSubmitting = false;
        this.toaster.error(getHttpErrorMessage(err));
        this.cdr.markForCheck();
      },
    });
  }
}
