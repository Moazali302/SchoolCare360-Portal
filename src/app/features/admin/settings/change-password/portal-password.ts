import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { PasswordFieldComponent } from '@app/shared/components/password-field/password-field';
import { ChangePasswordComponent } from './change-password';

/** The change-password form of the admin settings in the look of the teacher and student portals. */
@Component({
  selector: 'app-portal-password',
  imports: [ReactiveFormsModule, PasswordFieldComponent],
  templateUrl: './portal-password.html',
  styleUrl: './portal-password.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PortalPasswordComponent extends ChangePasswordComponent {}
  