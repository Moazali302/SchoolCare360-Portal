import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, finalize, map } from 'rxjs';
import { ApiResponse } from '@app/core/models/api-response.model';
import { SchoolFeeAccount } from '@app/core/models/school-settings.model';
import { SchoolSettingsService } from '@app/core/services/school-settings.service';
import { ToastService } from '@app/core/services/toast.service';
import { ConfirmDialogComponent } from '@app/shared/components/confirm-dialog/confirm-dialog';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { loadable } from '@app/shared/utlis/loadable.util';
import { fieldError, notBlank } from '../settings-form.util';

const EMPTY: SchoolFeeAccount = { bankName: '', accountTitle: '', accountNumber: '' };

/** The bank account that is printed on fee vouchers. */
@Component({
  selector: 'app-school-fee-account',
  imports: [ReactiveFormsModule, ConfirmDialogComponent, LoadStateComponent],
  templateUrl: './fee-account.html',
  styleUrl: './fee-account.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SchoolFeeAccountComponent {
  private readonly settings = inject(SchoolSettingsService);
  private readonly toaster = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  /** Without an account the form is empty. */
  readonly account = loadable(
    () => this.settings.getFeeAccount().pipe(map(({ data }) => data ?? EMPTY)),
    'Unable to load the fee account.',
  );
  readonly form = inject(FormBuilder).nonNullable.group({
    bankName: ['', [notBlank, Validators.maxLength(100)]],
    accountTitle: ['', [notBlank, Validators.maxLength(150)]],
    accountNumber: ['', [notBlank, Validators.pattern(/^[A-Za-z0-9 -]{5,34}$/)]],
  });
  readonly isSaving = signal(false);
  readonly isRemoving = signal(false);

  protected readonly fieldError = fieldError;

  constructor() {
    effect(() => {
      const account = this.account.data();
      if (account) this.form.reset(account);
    });
  }

  save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.change(
      this.settings.updateFeeAccount(this.form.getRawValue()),
      'Fee account saved. It is on the vouchers now.',
    );
  }

  remove(): void {
    this.change(this.settings.removeFeeAccount(), 'Fee account removed from the vouchers.');
  }

  private change(request: Observable<ApiResponse<SchoolFeeAccount | null>>, message: string): void {
    if (this.isSaving()) return;
    this.isSaving.set(true);
    request
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.isSaving.set(false);
          this.isRemoving.set(false);
        }),
      )
      .subscribe({
        next: ({ data }) => {
          this.account.set(data ?? EMPTY);
          this.toaster.success(message);
        },
        // The error interceptor already shows the message.
        error: () => undefined,
      });
  }
}
