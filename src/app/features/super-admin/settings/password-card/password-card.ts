import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { ChangePasswordComponent } from '@app/features/admin/settings/change-password/change-password';
import { PasswordFieldComponent } from '@app/shared/components/password-field/password-field';

/** The change-password form of the admin settings with a live list of the rules. */
@Component({
  selector: 'app-password-card',
  standalone: true,
  imports: [ReactiveFormsModule, PasswordFieldComponent],
  templateUrl: './password-card.html',
  styleUrl: './password-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PasswordCardComponent extends ChangePasswordComponent {
  rules(): { label: string; isMet: boolean }[] {
    const { newPassword, confirmPassword } = this.form.getRawValue();
    return [
      { label: 'At least 8 characters', isMet: newPassword.length >= 8 },
      {
        label: 'Uppercase and lowercase letters and numbers',
        isMet: [/[a-z]/, /[A-Z]/, /\d/].every((kind) => kind.test(newPassword)),
      },
      {
        label: 'Matches the confirmation',
        isMet: !!newPassword && newPassword === confirmPassword,
      },
    ];
  }
}
