import { ChangeDetectionStrategy, Component, OnDestroy, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from '@shared/components/sidebar/sidebar';
import { HeaderComponent } from '@app/header/header';
import { User, LanguageOption } from '../../../core/models/user.model';
import { AuthService } from '../../../core/auth/auth.service';
import { SuperAdminPhotoService } from '../../../core/services/super-admin-photo.service';

@Component({
  selector: 'app-super-admin-layout',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, HeaderComponent],
  templateUrl: './super-admin-layout.html',
  styleUrl: './super-admin-layout.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SuperAdminLayoutComponent implements OnDestroy {
  private readonly authService = inject(AuthService);
  private readonly photoService = inject(SuperAdminPhotoService);
  readonly photoUrl = this.photoService.url;
  readonly currentUser: User = this.buildCurrentUser();

  languages: LanguageOption[] = [{ code: 'en', label: 'English' }];
  activeLanguage = 'en';

  constructor() {
    this.photoService.load();
  }

  /** After logout someone else may log in. */
  ngOnDestroy(): void {
    this.photoService.set(null);
  }

  onLanguageChange(code: string): void {
    // TODO: wire up to i18n service
  }

  private buildCurrentUser(): User {
    const stored = this.authService.getCurrentUser();
    const role = this.authService.getRole();
    const name = stored?.name || 'SchoolCare360';
    return {
      id: stored?.id || 'super-admin',
      name,
      email: stored?.email || '',
      role: stored?.role || role || 'Super Admin',
      avatarUrl: stored?.avatarUrl,
      initials: name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase(),
    };
  }
}