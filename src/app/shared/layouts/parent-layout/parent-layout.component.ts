import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from '@shared/components/sidebar/sidebar';
import { HeaderComponent } from '@app/header/header';
import { User } from '../../../core/models/user.model';
import { AuthService } from '../../../core/auth/auth.service';

/** The student portal. */
@Component({
  selector: 'app-parent-layout',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, HeaderComponent],
  template: `
    <app-sidebar />
    <div class="parent-layout__main">
      <app-header [currentUser]="currentUser" />
      <div class="parent-layout__content"><router-outlet /></div>
    </div>
  `,
  styleUrl: './parent-layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ParentLayoutComponent {
  private readonly authService = inject(AuthService);
  readonly currentUser: User = this.buildCurrentUser();

  private buildCurrentUser(): User {
    const stored = this.authService.getCurrentUser();
    const name = stored?.name || 'Student';
    return {
      id: stored?.id || 'student',
      name,
      email: stored?.email || '',
      role: stored?.role || this.authService.getRole() || 'Student',
      initials: name.charAt(0).toUpperCase(),
    };
  }
}
