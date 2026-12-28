import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { SuperAdminDashboard } from '@app/core/models/super-admin-dashboard.model';
import { SuperAdminRevenueAnalytics } from '@app/core/models/super-admin-revenue.model';
import { SuperAdminDashboardService } from '@app/core/services/super-admin-dashboard.service';
import { SuperAdminDashboardComponent } from './super-admin-dashboard';

const DASHBOARD: SuperAdminDashboard = {
  summary: {
    totalSchools: { total: 14, previousPeriodTotal: 10, percentageChange: 40 },
    activeStudents: { total: 120, previousPeriodTotal: null, percentageChange: null },
    totalTeachers: { total: 18, previousPeriodTotal: null, percentageChange: null },
    expiringSubscriptions: { total: 3, urgent: 1, expiringWithinDays: 30, urgentWithinDays: 7 },
    openComplaints: { total: 5, critical: 2 },
    totalAnnouncements: { total: 10 },
    newDemoRequests: { total: 2 },
  },
  revenueAnalytics: {
    available: false,
    currentMonthRevenue: null,
    currency: 'PKR',
    trend: [],
    reason: 'No payment ledger.',
  },
  feeCollection: {
    available: true,
    rate: null,
    collected: 100,
    expected: 0,
    currency: 'PKR',
    period: { from: '2026-10-01', toExclusive: '2026-11-01' },
    definition: 'Fee records due this month.',
  },
  recentActivity: [
    {
      id: 'activity-1',
      type: 'PLATFORM_ACTIVITY',
      message: 'A platform record was updated',
      createdAt: '2026-10-31T12:00:00.000Z',
      metadata: { privateValue: 'must not render' },
    },
  ],
  expiringSubscriptions: [
    {
      schoolId: 2,
      schoolName: 'Later School',
      plan: 'basic',
      planName: 'Basic',
      expiresAt: '2026-11-10T00:00:00.000Z',
      daysRemaining: 10,
      isUrgent: false,
    },
    {
      schoolId: 1,
      schoolName: 'Soon School',
      plan: 'premium',
      planName: 'Premium',
      expiresAt: '2026-11-02T00:00:00.000Z',
      daysRemaining: 2,
      isUrgent: true,
    },
  ],
  recentlyAddedSchools: [
    {
      schoolId: 12,
      schoolName: 'Green Valley School',
      city: 'Lahore',
      plan: 'premium',
      status: 'approved',
      addedAt: '2026-12-10T10:30:00.000Z',
    },
  ],
  demoRequests: [
    {
      id: 'demo-1',
      name: 'Ahmed Khan',
      email: 'ahmed@example.com',
      phone: '+923001234567',
      instituteName: 'Green Valley School',
      comment: 'Interested in the Premium plan',
      status: 'new',
      createdAt: '2026-12-10T11:00:00.000Z',
    },
  ],
  definitions: { revenue: 'No payment ledger.' },
};

const REVENUE: SuperAdminRevenueAnalytics = {
  summary: { expected: 600, collected: 400, collectionRate: 66.67, assignmentCount: 3 },
  trend: [
    {
      period: '2026-07',
      label: 'Jul',
      available: false,
      partial: false,
      expected: null,
      collected: null,
      collectionRate: null,
      assignmentCount: null,
    },
    {
      period: '2026-08',
      label: 'Aug',
      available: true,
      partial: false,
      expected: 300,
      collected: 200,
      collectionRate: 66.67,
      assignmentCount: 1,
    },
    {
      period: '2026-09',
      label: 'Sep',
      available: true,
      partial: true,
      expected: 300,
      collected: 200,
      collectionRate: 66.67,
      assignmentCount: 2,
    },
  ],
  currency: 'PKR',
  trackingStartedAt: '2026-08-01T00:00:00.000Z',
};

describe('SuperAdminDashboardComponent', () => {
  let getDashboard: ReturnType<typeof vi.fn>;
  let getRevenueAnalytics: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    getDashboard = vi.fn(() => of({ data: DASHBOARD }));
    getRevenueAnalytics = vi.fn(() => of({ data: REVENUE }));
    TestBed.configureTestingModule({
      imports: [SuperAdminDashboardComponent],
      providers: [
        provideRouter([]),
        { provide: SuperAdminDashboardService, useValue: { getDashboard, getRevenueAnalytics } },
      ],
    });
  });

  function render() {
    const fixture = TestBed.createComponent(SuperAdminDashboardComponent);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const text = (selector: string) =>
      Array.from(element.querySelectorAll(selector), (node) =>
        node.innerHTML
          .replace(/<[^>]*>/g, ' ')
          .replace(/&nbsp;/g, ' ')
          .replace(/\s+/g, ' ')
          .trim(),
      );
    return { fixture, element, text, component: fixture.componentInstance };
  }

  it('shows the real platform totals, announcements included', () => {
    const { text } = render();

    expect(text('.stat-card')).toEqual([
      '▲ 40% Total Schools 14 vs previous period',
      'No comparison Active Students 120 Comparison unavailable',
      'No comparison Total Teachers 18 Comparison unavailable',
      'Within 30 days Expiring Subscriptions 3 1 urgent · within 7 days',
      '5 open Open Complaints 5 2 critical',
      'Platform Total Announcements 10 Platform announcements',
    ]);
  });

  it('links only the cards that have a page', () => {
    const { element } = render();

    expect(
      Array.from(element.querySelectorAll('.stat-card'), (card) => card.getAttribute('href')),
    ).toEqual([
      '/super-admin/schools',
      null,
      null,
      '/super-admin/subscriptions',
      '/super-admin/complaints',
      '/super-admin/announcements',
    ]);
  });

  it('draws no bar for untracked months and marks the partial month', () => {
    const { element, text } = render();

    expect(element.querySelectorAll('.chart__bar--collected').length).toBe(2);
    expect(text('.chart__untracked')).toEqual(['Not tracked']);
    expect(text('.chart__partial')).toEqual(['Partial month']);
    expect(text('.chart__tick')).toEqual(['Rs 0', 'Rs 100', 'Rs 200', 'Rs 300']);
  });

  it('shows the details of a month on hover', () => {
    const { fixture, element, text } = render();
    expect(text('.chart__tooltip')).toEqual([]);

    element.querySelectorAll('.chart__col')[1].dispatchEvent(new Event('mouseenter'));
    fixture.detectChanges();

    expect(text('.chart__tooltip')).toEqual([
      'August 2026 Collected Rs 200 Expected Rs 300 Collection rate 66.67% Package assignments 1',
    ]);
  });

  it('shows the package collection rate and what is left to collect', () => {
    const { text } = render();

    expect(text('.donut__percent')).toEqual(['66.67%']);
    expect(text('.rate-note')).toEqual(['Rs 200 still to collect']);
  });

  it('explains a missing collection rate', () => {
    getRevenueAnalytics.mockReturnValue(
      of({ data: { ...REVENUE, summary: { ...REVENUE.summary, collectionRate: null } } }),
    );

    expect(render().text('.rate-note')).toEqual(['Not enough data yet']);
  });

  it('loads the chosen range and ignores the answer of an earlier one', () => {
    const { component } = render();
    const slow = new Subject<{ data: SuperAdminRevenueAnalytics }>();
    getRevenueAnalytics.mockReturnValueOnce(slow);

    component.loadRevenue(12);
    component.loadRevenue(3);
    slow.next({ data: { ...REVENUE, trend: [] } });

    expect(getRevenueAnalytics).toHaveBeenLastCalledWith(3);
    expect(component.months()).toBe(3);
    expect(component.revenue()).toBe(REVENUE);
  });

  it('goes back to the shown range when another one fails to load', () => {
    const { component } = render();
    getRevenueAnalytics.mockReturnValueOnce(throwError(() => new Error('offline')));

    component.loadRevenue(12);

    expect(component.months()).toBe(REVENUE.trend.length);
    expect(component.revenue()).toBe(REVENUE);
  });

  it('lists demo requests and opens one with its contact links', () => {
    const { fixture, element, text } = render();
    expect(getDashboard).toHaveBeenCalledWith({ demoRequestsLimit: 4 });
    expect(text('.requests__links .badge')).toEqual(['2 new']);
    expect(text('.requests li')).toEqual([
      'AK Ahmed Khan Green Valley School · 10 Dec 2026 New View',
    ]);

    element.querySelector<HTMLButtonElement>('.requests button')!.click();
    fixture.detectChanges();

    expect(element.querySelector('a[href="mailto:ahmed@example.com"]')).toBeTruthy();
    expect(element.querySelector('a[href="tel:+923001234567"]')).toBeTruthy();
    expect(element.textContent).toContain('Interested in the Premium plan');
  });

  it('opens the add school form from the quick actions', () => {
    const { element } = render();

    expect(element.querySelector('.quick-actions__item')?.getAttribute('href')).toBe(
      '/super-admin/schools/add',
    );
  });

  it('offers a retry when the dashboard cannot be loaded', () => {
    getDashboard.mockReturnValueOnce(throwError(() => new Error('offline')));
    const { fixture, element, text } = render();
    expect(text('.stat-card')).toEqual([]);

    element.querySelector<HTMLButtonElement>('[role="alert"] button')!.click();
    fixture.detectChanges();

    expect(text('.stat-card').length).toBe(6);
  });

  it('does not expose private activity metadata', () => {
    expect(render().element.textContent).not.toContain('must not render');
  });
});
