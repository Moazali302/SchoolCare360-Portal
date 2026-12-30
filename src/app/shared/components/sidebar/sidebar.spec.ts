import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { SidebarService } from '@core/services/sidebar.service';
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

  it('starts open on a page inside the menu', () => {
    expect(render('/super-admin/contact-messages').children()).toEqual(pages);
  });
});
