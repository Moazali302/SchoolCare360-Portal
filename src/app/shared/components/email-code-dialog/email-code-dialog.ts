import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog';

/** Asks for the code that was sent to a new login email. */
@Component({
  selector: 'app-email-code-dialog',
  imports: [ReactiveFormsModule, ConfirmDialogComponent],
  templateUrl: './email-code-dialog.html',
  styleUrl: './email-code-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmailCodeDialogComponent {
  readonly newEmail = input.required<string>();
  readonly currentEmail = input.required<string>();
  readonly isBusy = input(false);

  /** The six digits. */
  readonly confirmed = output<string>();
  readonly cancelled = output<void>();

  readonly code = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.pattern(/^\d{6}$/)],
  });

  confirm(): void {
    this.code.markAsTouched();
    if (this.code.valid && !this.isBusy()) this.confirmed.emit(this.code.value);
  }
}
