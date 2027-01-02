import { ChangeDetectionStrategy, Component, Input, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationStart, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { SidebarService } from '@core/services/sidebar.service';
import { AuthService } from '@core/auth/auth.service';
import { Role } from '@core/constants/roles.constants';
import { CurrentPlanService } from '@core/services/current-plan.service';
import { PlanFeature } from '@core/models/plan.model';
import { SIDEBAR_MENUS } from './sidbar-menu.config';
import { LogoMarkComponent } from '../logo-mark/logo-mark';
import {SidebarConfig} from '@core/models/sidbar-menu.model';

/**
 * Drop this into any layout: <app-sidebar />
 * It resolves the current user's role via AuthService and renders that
 * role's menu from SIDEBAR_MENUS. No per-layout wiring needed.
 *
 * `role` input is optional — only use it to force a specific role
 * (e.g. Storybook/preview), normal app usage should leave it unset.
 */
@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, LogoMarkComponent],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'isOpen.set(false)' },
})
export class SidebarComponent {
  @Input() role: Role | null = null;

  config: SidebarConfig | null = null;
  readonly isOpen = inject(SidebarService).isOpen;
  /** Label of the open menu group. */
  readonly openGroup = signal<string | null>(null);
  private readonly plan = inject(CurrentPlanService);

  constructor(private readonly authService: AuthService) {
    this.role ??= this.authService.getRole() as Role | null;
    this.config = this.role ? (SIDEBAR_MENUS[this.role] ?? null) : null;

    const router = inject(Router);
    this.openGroup.set(this.groupOf(router.url));
    router.events
      .pipe(
        filter((event) => event instanceof NavigationStart),
        takeUntilDestroyed(),
      )
      .subscribe(({ url }) => {
        this.isOpen.set(false);
        // Also when a link outside the menu leads there, such as a notification.
        this.openGroup.update((open) => this.groupOf(url) ?? open);
      });
  }

  isLocked(feature?: PlanFeature): boolean {
    return !!feature && !this.plan.isOpen(feature);
  }

  /** The admin sees what an upgrade would bring; for the others it would lead nowhere. */
  isShown(feature?: PlanFeature): boolean {
    if (this.role === Role.STUDENT) return this.plan.isOpen('student_portal');
    return this.role === Role.ADMIN || !this.isLocked(feature);
  }

  toggleGroup(label: string): void {
    this.openGroup.update((open) => (open === label ? null : label));
  }

  /** The group holding the current page, so a reload keeps it open. */
  private groupOf(url: string): string | null {
    const group = this.config?.items.find(
      (item) =>
        'children' in item &&
        item.children.some(({ route }) => url.startsWith(`${this.config?.basePath}/${route}`)),
    );
    return group?.label ?? null;
  }
}