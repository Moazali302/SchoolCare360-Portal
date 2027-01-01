import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { SidebarService } from '@core/services/sidebar.service';
import { SchoolPlan } from '@core/models/plan.model';
import { CurrentPlanService } from '@core/services/current-plan.service';
import { AuthService } from '@core/auth/auth.service';
import { Role } from '@core/constants/roles.constants';
import { SidebarComponent } from './sidebar';

describe('SidebarComponent', () => {
  const render = (url: string, role = Role.SUPER_ADMIN) => {
    TestBed.configureTestingModule({
      imports: [SidebarComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { getRole: () => role } },
      ],
    });
    vi.spyOn(TestBed.inject(Router), 'url', 'get').mockReturnValue(url);
    const fixture = TestBed.createComponent(SidebarComponent);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    return {
      fixture,
      group: element.querySelector<HTMLButtonElement>('.sidebar__group')!,
      children: () =>
        [...element.querySelectorAll('.sidebar__sublist a')].map((link) => link.getAttribute('href')),
    };
  };
  const pages = [
    '/super-admin/demo-requests',
    '/super-admin/contact-messages',
    '/super-admin/reviews',
  ];

  it('shows the website pages when the Website menu is clicked', () => {
    const { fixture, group, children } = render('/super-admin/dashboard');
    expect(group.textContent).toContain('Website');
    expect(children()).toEqual([]);

    group.click();
    fixture.detectChanges();
    expect(children()).toEqual(pages);

    group.click();
    fixture.detectChanges();
    expect(children()).toEqual([]);
  });

  it('links to pages with more than one part in their address', () => {
    expect(render('/admin/documents/leaving', Role.ADMIN).children()).toEqual([
      '/admin/documents/leaving',
      '/admin/documents/character',
      '/admin/documents/admit-cards',
      '/admin/documents/result-cards',
    ]);
  });

  it('closes the drawer on the close button, Escape and navigation', async () => {
    const { fixture } = render('/super-admin/dashboard');
    const { isOpen } = TestBed.inject(SidebarService);
    const element: HTMLElement = fixture.nativeElement;
    const closers = [
      () => element.querySelector<HTMLButtonElement>('.sidebar__close')!.click(),
      () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })),
      () => TestBed.inject(Router).navigateByUrl('/'),
    ];

    for (const close of closers) {
      isOpen.set(true);
      fixture.detectChanges();
      expect(element.querySelector('.sidebar--open')).not.toBeNull();
      await close();
      expect(isOpen()).toBe(false);
    }
  });

  it('opens the add school page from the button at the bottom', () => {
    const element: HTMLElement = render('/super-admin/dashboard').fixture.nativeElement;
    expect(element.querySelector('.sidebar__footer-btn')?.getAttribute('href')).toBe(
      '/super-admin/schools/add',
    );
  });

  it('gives students their voucher at the bottom, without a plus sign', () => {
    const element: HTMLElement = render('/parent/dashboard', Role.STUDENT).fixture.nativeElement;
    const button = element.querySelector('.sidebar__footer-btn');
    expect(button?.getAttribute('href')).toBe('/parent/fees/voucher');
    expect(button?.textContent?.trim()).toBe('Download Voucher');
  });

  describe('on a plan without every feature', () => {
    const links = (role: Role) => {
      const { fixture } = render('/', role);
      TestBed.inject(CurrentPlanService).plan.set({
        plan: 'Basic',
        features: ['student_portal', 'leaves', 'documents', 'teacher_check_in'].map((key) => ({
          key,
          label: key,
          plan: 'Advanced',
          isOpen: false,
        })),
      } as SchoolPlan);
      fixture.detectChanges();
      return [...(fixture.nativeElement as HTMLElement).querySelectorAll('a')].map((link) => ({
        href: link.getAttribute('href'),
        isLocked: !!link.querySelector('.sidebar__lock'),
      }));
    };

    it('shows the admin what is locked, a whole menu as one link', () => {
      const shown = links(Role.ADMIN);
      expect(shown).toContainEqual({ href: '/admin/documents/leaving', isLocked: true });
      expect(shown).toContainEqual({ href: '/admin/students', isLocked: false });
    });

    it('leaves it out for teachers, with the button at the bottom', () => {
      const hrefs = links(Role.TEACHER).map(({ href }) => href);
      expect(hrefs).toContain('/teacher/attendance');
      expect(hrefs).not.toContain('/teacher/leaves');
      expect(hrefs).not.toContain('/teacher/attendance?tab=mine');
    });

    it('is empty for students without their portal', () => {
      expect(links(Role.STUDENT)).toEqual([]);
    });
  });

  it('starts open on a page inside the menu', () => {
    expect(render('/super-admin/contact-messages').children()).toEqual(pages);
  });
});
