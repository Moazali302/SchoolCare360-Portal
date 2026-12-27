import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AdminDashboard, DashboardFeeMonth } from '@app/core/models/admin-dashboard.model';
import { AdminDashboardService } from '@app/core/services/admin-dashboard.service';
import { AdminDashboardComponent } from './admin-dashboard';
import { buildDonut, buildFeeChart, buildSparkline } from './dashboard-charts.util';

const feeMonths: DashboardFeeMonth[] = Array.from({ length: 36 }, (_, index) => ({
  month: `${2024 + Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`,
  collected: 300,
  pending: 100,
  overdue: 40,
}));
const trend = [
  { month: '2026-11', count: 10 },
  { month: '2026-12', count: 12 },
];
const DASHBOARD: AdminDashboard = {
  date: '2026-12-27',
  students: { total: 12, newThisMonth: 2, presentPercent: null, trend },
  teachers: { total: 3, presentToday: 1, onLeaveToday: 1, trend },
  announcements: { active: 1, scheduled: 0, postedThisWeek: 1, trend, recent: [] },
  complaints: {
    open: 1,
    inProgress: 1,
    trend,
    recent: [
      {
        id: 'c1',
        complaintNo: 1,
        title: 'Fan broken',
        status: 'OPEN',
        createdAt: '2026-12-20T08:00:00.000Z',
        senderRole: 'student',
        className: '6-A',
      },
    ],
  },
  feeMonths,
};

describe('dashboard charts', () => {
  it('groups fees into months, quarters and years', () => {
    expect(buildFeeChart(feeMonths, 'Monthly').bars.map(({ label }) => label)).toEqual([
      'Jul', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec',
    ]);
    const quarters = buildFeeChart(feeMonths, 'Quarterly').bars;
    expect(quarters.map(({ label }) => label)).toEqual(['Q1 2026', 'Q2 2026', 'Q3 2026', 'Q4 2026']);
    expect(quarters[3]).toMatchObject({ collected: 900, pending: 300, overdue: 120, rate: 75, month: '2026-12' });
    const years = buildFeeChart(feeMonths, 'Yearly').bars;
    expect(years.map(({ label, collected }) => [label, collected])).toEqual([
      ['2024', 3600], ['2025', 3600], ['2026', 3600],
    ]);
  });

  it('keeps every bar inside a readable axis, also without fees', () => {
    const { bars, ticks } = buildFeeChart(feeMonths, 'Monthly');
    expect(ticks.map(({ label }) => label)).toEqual(['100', '200', '300', '400']);
    expect(bars[0]).toMatchObject({ collectedPct: 75, pendingPct: 25 });
    const empty = buildFeeChart([{ month: '2026-12', collected: 0, pending: 0, overdue: 0 }], 'Monthly');
    expect(empty.bars[0]).toMatchObject({ rate: null, collectedPct: 0, pendingPct: 0 });
  });

  it('splits overdue from pending and draws equal counts as a flat line', () => {
    expect(buildDonut(feeMonths[0]).map(({ amount, percent }) => [amount, percent])).toEqual([
      [300, 75], [60, 15], [40, 10],
    ]);
    const flat = buildSparkline([trend[0], { ...trend[1], count: 10 }], 'students');
    expect(flat.line).toBe('0.0,14.0 80.0,14.0');
  });
});

describe('AdminDashboardComponent', () => {
  let fixture: ComponentFixture<AdminDashboardComponent>;
  let service: { getDashboard: ReturnType<typeof vi.fn> };
  const element = (selector: string) => fixture.nativeElement.querySelector(selector);
  const create = () => {
    fixture = TestBed.createComponent(AdminDashboardComponent);
    fixture.detectChanges();
  };

  beforeEach(() => {
    vi.useFakeTimers();
    service = { getDashboard: vi.fn(() => of({ data: DASHBOARD })) };
    TestBed.configureTestingModule({
      imports: [AdminDashboardComponent],
      providers: [
        provideRouter([]),
        { provide: AdminDashboardService, useValue: service },
      ],
    });
  });
  afterEach(() => vi.useRealTimers());

  it('shows the figures of the API and links each card to its page', () => {
    create();
    expect(element('h1').textContent.trim()).toBe('Dashboard');
    const cards = [...fixture.nativeElement.querySelectorAll('a.stat-card')] as HTMLAnchorElement[];
    expect(cards.map((card) => card.getAttribute('href'))).toEqual([
      '/admin/students', '/admin/teachers', '/admin/announcements', '/admin/complaints',
    ]);
    expect(cards[0].textContent).toContain('attendance not marked today');
    expect(cards[3].textContent).toContain('1 waiting for a response');
    expect(fixture.nativeElement.textContent).toContain('Student · 6-A · 20 Dec');
    expect(fixture.nativeElement.textContent).toContain('No announcements yet.');
  });

  it('shows details on hover and opens the fees of that month', () => {
    create();
    const bar: HTMLAnchorElement = element('.chart__col');
    expect(element('.chart__tooltip')).toBeNull();
    bar.dispatchEvent(new MouseEvent('mouseenter'));
    fixture.detectChanges();
    expect(element('.chart__tooltip').textContent).toContain('July 2026');
    expect(element('.chart__tooltip').textContent).toContain('Rs 300');
    expect(bar.getAttribute('href')).toBe('/admin/fees?month=2026-07');

    element('.donut__segment--overdue').dispatchEvent(new MouseEvent('mouseenter'));
    fixture.detectChanges();
    expect(element('.donut__center').textContent).toContain('10%');
  });

  it('refreshes silently and keeps the figures when that fails', () => {
    create();
    service.getDashboard.mockReturnValue(throwError(() => new Error('offline')));
    vi.advanceTimersByTime(60_000);
    fixture.detectChanges();
    expect(service.getDashboard.mock.calls).toEqual([[false], [true]]);
    expect(element('.stats')).not.toBeNull();
    expect(element('[role=alert]')).toBeNull();
  });

  it('offers a retry when the first load fails', () => {
    service.getDashboard.mockReturnValueOnce(throwError(() => new Error('offline')));
    create();
    expect(element('[role=alert]')).not.toBeNull();
    element('[role=alert] button').click();
    fixture.detectChanges();
    expect(element('a.stat-card')).not.toBeNull();
  });
});
