import { ChangeDetectionStrategy, Component, OnDestroy, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from '@shared/components/sidebar/sidebar';
import { HeaderComponent } from '@app/header/header';
import { PlanBannerComponent } from '@shared/components/plan-banner/plan-banner';
import { User, LanguageOption } from '../../../core/models/user.model';
import { AuthService } from '../../../core/auth/auth.service';
import { SchoolLogoService } from '../../../core/services/school-logo.service';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, HeaderComponent, PlanBannerComponent],
  templateUrl: './admin-layout.component.html',
  styleUrl: './admin-layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminLayoutComponent implements OnDestroy {
  private readonly authService = inject(AuthService);
  private readonly logoService = inject(SchoolLogoService);
  readonly logoUrl = this.logoService.url;
  readonly currentUser: User = this.buildCurrentUser();

  languages: LanguageOption[] = [{ code: 'en', label: 'English' }];
  activeLanguage = 'en';

  constructor() {
    this.logoService.load();
  }

  /** After logout the next admin may belong to another school. */
  ngOnDestroy(): void {
    this.logoService.set(null);
  }

  onSearch(term: string): void {
    // TODO: wire up to search service
  }

  onLanguageChange(code: string): void {
    // TODO: wire up to i18n service
  }

  private buildCurrentUser(): User {
    const stored = this.authService.getCurrentUser();
    const role = this.authService.getRole();
    const name = stored?.name || 'Admin';
    return {
      id: stored?.id || 'admin',
      name,
      email: stored?.email || '',
      role: stored?.role || role || 'Admin',
      avatarUrl: stored?.avatarUrl,
      initials: name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase(),
    };
  }
}