import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { CampusLocationComponent } from './campus-location/campus-location';
import { ChangePasswordComponent } from './change-password/change-password';
import { SchoolFeeAccountComponent } from './fee-account/fee-account';
import { SchoolProfileComponent } from './school-profile/school-profile';

const TABS = [
  { value: 'profile', label: 'School Profile' },
  { value: 'campus', label: 'Campus Location' },
  { value: 'fee-account', label: 'Fee Account' },
  { value: 'password', label: 'Change Password' },
] as const;

type SettingsTab = (typeof TABS)[number]['value'];

@Component({
  selector: 'app-admin-settings',
  standalone: true,
  imports: [
    SchoolProfileComponent,
    CampusLocationComponent,
    ChangePasswordComponent,
    SchoolFeeAccountComponent,
  ],
  templateUrl: './settings.html',
  styleUrl: './settings.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminSettingsComponent {
  readonly tabs = TABS;
  readonly activeTab = signal<SettingsTab>('profile');
  /** Its Save and Cancel buttons sit in the page header. */
  readonly campus = viewChild(CampusLocationComponent);
}
