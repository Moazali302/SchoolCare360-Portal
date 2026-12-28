import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, finalize } from 'rxjs';
import { DemoRequestStatus } from '@app/core/models/demo-request.model';
import {
  SuperAdminDashboard,
  SuperAdminDashboardDemoRequest,
  SuperAdminDashboardSummary,
} from '@app/core/models/super-admin-dashboard.model';
import { SuperAdminRevenueAnalytics } from '@app/core/models/super-admin-revenue.model';
import { SuperAdminDashboardService } from '@app/core/services/super-admin-dashboard.service';
import {
  DONUT_RADIUS,
  formatCompactRupees,
  formatRupees,
} from '@app/features/admin/admin-dashboard/dashboard-charts.util';
import { initials } from '@app/features/teacher/pages/attendance/teacher-attendance.utils';
import { LeadDetailComponent, WebsiteLead } from '@app/shared/components/lead-detail/lead-detail';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import { buildRevenueChart } from './revenue-chart.util';

type Tone = 'blue' | 'teal' | 'purple' | 'amber' | 'red' | 'green' | 'grey';

interface StatCard {
  label: string;
  value: number;
  /** Null where the super admin has no page for it. */
  route: string | null;
  tone: Tone;
  /** File name in /svg. */
  icon: string;
  badge: string;
  badgeTone: Tone;
  caption: string;
}

const DEMO_REQUESTS_SHOWN = 4;

const DEMO_STATUS: Record<DemoRequestStatus, { label: string; tone: Tone }> = {
  new: { label: 'New', tone: 'amber' },
  contacted: { label: 'Contacted', tone: 'purple' },
  converted: { label: 'Converted', tone: 'green' },
  rejected: { label: 'Rejected', tone: 'red' },
};

const QUICK_ACTIONS: {
  label: string;
  description: string;
  icon: string;
  route: string;
}[] = [
  {
    label: 'Add New School',
    description: 'Register a school',
    icon: 'school',
    route: '/super-admin/schools/add',
  },
  {
    label: 'Subscriptions',
    description: 'Plans and renewals',
    icon: 'subscription',
    route: '/super-admin/subscriptions',
  },
  {
    label: 'New Announcement',
    description: 'Post to all schools',
    icon: 'announcement',
    route: '/super-admin/announcements',
  },
  {
    label: 'Demo Requests',
    description: 'Follow up with leads',
    icon: 'demo',
    route: '/super-admin/demo-requests',
  },
];

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [DatePipe, NgTemplateOutlet, RouterLink, LeadDetailComponent],
  templateUrl: './super-admin-dashboard.html',
  styleUrl: './super-admin-dashboard.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SuperAdminDashboardComponent {
  private readonly dashboardService = inject(SuperAdminDashboardService);
  private readonly destroyRef = inject(DestroyRef);

  readonly monthOptions = [3, 6, 12];
  readonly quickActions = QUICK_ACTIONS;
  readonly demoStatus = DEMO_STATUS;
  readonly donutRadius = DONUT_RADIUS;
  readonly initials = initials;
  readonly formatRupees = formatRupees;
  readonly formatCompactRupees = formatCompactRupees;

  readonly dashboard = signal<SuperAdminDashboard | null>(null);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');

  readonly revenue = signal<SuperAdminRevenueAnalytics | null>(null);
  readonly isRevenueLoading = signal(false);
  readonly revenueError = signal('');
  readonly months = signal(6);
  /** Index of the bar under the pointer or focus. */
  readonly hoveredBar = signal<number | null>(null);

  readonly openedRequest = signal<WebsiteLead | null>(null);

  readonly stats = computed(() => {
    const dashboard = this.dashboard();
    return dashboard ? buildStats(dashboard.summary) : [];
  });
  readonly chart = computed(() => buildRevenueChart(this.revenue()?.trend ?? []));
  /** The hovered bar, else the current month. */
  readonly activeBar = computed(() => this.hoveredBar() ?? this.chart().bars.length - 1);
  readonly hasUntrackedMonths = computed(() =>
    this.chart().bars.some(({ isTracked }) => !isTracked),
  );
  readonly trackingStartedAt = computed(() => this.revenue()?.trackingStartedAt ?? null);
  readonly rate = computed(() => {
    const summary = this.revenue()?.summary;
    if (!summary) return null;
    const { collected, expected, collectionRate } = summary;
    const circumference = 2 * Math.PI * DONUT_RADIUS;
    const share = Math.min(collectionRate ?? 0, 100) / 100;
    return {
      text: formatRate(collectionRate),
      isComplete: collectionRate !== null && collectionRate >= 100,
      dashArray: `${share * circumference} ${circumference}`,
      note:
        collectionRate === null
          ? 'Not enough data yet'
          : collectionRate >= 100
            ? 'All assigned package value collected'
            : `${formatRupees(expected - collected)} still to collect`,
      noteTone: (collectionRate === null
        ? 'grey'
        : collectionRate >= 100
          ? 'green'
          : 'amber') as Tone,
    };
  });

  private dashboardRequest?: Subscription;
  private revenueRequest?: Subscription;

  constructor() {
    this.load();
  }

  load(): void {
    this.loadDashboard();
    this.loadRevenue(this.months());
  }

  loadDashboard(): void {
    this.dashboardRequest?.unsubscribe();
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.dashboardRequest = this.dashboardService
      .getDashboard({ demoRequestsLimit: DEMO_REQUESTS_SHOWN })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: ({ data }) => this.dashboard.set(data),
        error: (error: unknown) =>
          this.errorMessage.set(getHttpErrorMessage(error, 'Unable to load the dashboard.')),
      });
  }

  loadRevenue(months: number): void {
    this.revenueRequest?.unsubscribe();
    this.months.set(months);
    this.hoveredBar.set(null);
    this.isRevenueLoading.set(true);
    this.revenueError.set('');
    this.revenueRequest = this.dashboardService
      .getRevenueAnalytics(months)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isRevenueLoading.set(false)),
      )
      .subscribe({
        next: ({ data }) => this.revenue.set(data),
        error: (error: unknown) => {
          this.revenueError.set(getHttpErrorMessage(error, 'Unable to load the revenue.'));
          // The chart keeps the last loaded range, so the selected button goes back to it.
          this.months.set(this.revenue()?.trend.length ?? months);
        },
      });
  }

  formatRate(rate: number | null): string {
    return formatRate(rate);
  }

  openRequest(request: SuperAdminDashboardDemoRequest): void {
    this.openedRequest.set({
      full_name: request.name,
      school_name: request.instituteName,
      email: request.email,
      phone: request.phone,
      message: request.comment,
      status: request.status,
      created_at: request.createdAt,
    });
  }
}

function formatRate(rate: number | null): string {
  return rate === null ? '—' : `${rate}%`;
}

function buildStats(summary: SuperAdminDashboardSummary): StatCard[] {
  const { expiringSubscriptions: expiring, openComplaints: complaints } = summary;
  return [
    {
      label: 'Total Schools',
      value: summary.totalSchools.total,
      route: '/super-admin/schools',
      tone: 'blue',
      icon: 'school',
      ...comparison(summary.totalSchools.percentageChange),
    },
    {
      label: 'Active Students',
      value: summary.activeStudents.total,
      route: null,
      tone: 'teal',
      icon: 'school',
      ...comparison(summary.activeStudents.percentageChange),
    },
    {
      label: 'Total Teachers',
      value: summary.totalTeachers.total,
      route: null,
      tone: 'purple',
      icon: 'school',
      ...comparison(summary.totalTeachers.percentageChange),
    },
    {
      label: 'Expiring Subscriptions',
      value: expiring.total,
      route: '/super-admin/subscriptions',
      tone: 'amber',
      icon: 'subscription',
      badge: expiring.total ? `Within ${expiring.expiringWithinDays} days` : 'All safe',
      badgeTone: expiring.urgent ? 'red' : expiring.total ? 'amber' : 'green',
      caption: `${expiring.urgent} urgent · within ${expiring.urgentWithinDays} days`,
    },
    {
      label: 'Open Complaints',
      value: complaints.total,
      route: '/super-admin/complaints',
      tone: 'red',
      icon: 'complaint',
      badge: complaints.total ? `${complaints.total} open` : 'None open',
      badgeTone: complaints.total ? 'red' : 'green',
      caption: `${complaints.critical} critical`,
    },
    {
      label: 'Total Announcements',
      value: summary.totalAnnouncements.total,
      route: '/super-admin/announcements',
      tone: 'green',
      icon: 'announcement',
      badge: 'Platform',
      badgeTone: 'blue',
      caption: 'Platform announcements',
    },
  ];
}

function comparison(
  change: number | null | undefined,
): Pick<StatCard, 'badge' | 'badgeTone' | 'caption'> {
  if (change == null) {
    return { badge: 'No comparison', badgeTone: 'grey', caption: 'Comparison unavailable' };
  }
  const caption = 'vs previous period';
  if (!change) return { badge: 'No change', badgeTone: 'grey', caption };
  return change > 0
    ? { badge: `▲ ${change}%`, badgeTone: 'green', caption }
    : { badge: `▼ ${Math.abs(change)}%`, badgeTone: 'red', caption };
}
