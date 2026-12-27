import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DOCUMENT, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, Subject, catchError, filter, fromEvent, interval, map, merge, startWith, switchMap } from 'rxjs';
import {
  AdminDashboard,
  DashboardAnnouncement,
  DashboardComplaint,
} from '@app/core/models/admin-dashboard.model';
import { COMPLAINT_STATUS_LABELS } from '@app/core/models/Complaint.model';
import { AdminDashboardService } from '@app/core/services/admin-dashboard.service';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import {
  ChartPeriod,
  DONUT_RADIUS,
  DonutSegment,
  Sparkline,
  buildDonut,
  buildFeeChart,
  buildSparkline,
  formatCompactRupees,
  formatMonth,
  formatRupees,
} from './dashboard-charts.util';

interface StatCard {
  id: 'students' | 'teachers' | 'announcements' | 'complaints';
  label: string;
  value: number;
  route: string;
  tone: 'indigo' | 'teal' | 'amber' | 'red';
  highlight: string;
  highlightTone: 'success' | 'teal' | 'danger' | 'neutral';
  note: string;
  sparkline: Sparkline;
}

const REFRESH_MS = 60_000;

const PERIOD_CAPTIONS: Record<ChartPeriod, string> = {
  Monthly: 'last 6 months',
  Quarterly: 'last 4 quarters',
  Yearly: 'last 3 years',
};

const RECIPIENT_LABELS: Record<DashboardAnnouncement['target'], string> = {
  all: 'Everyone',
  students: 'Students',
  teachers: 'Teachers',
  staff: 'All Staff',
  parents: 'Parents',
};

const QUICK_ACTIONS = [
  { label: 'Collect fee', route: '/admin/fees', icon: '/svg/fees.svg' },
  { label: 'Create schedule', route: '/admin/schedule/create', icon: '/svg/class-schedule.svg' },
  { label: 'Add teacher', route: '/admin/teachers/add', icon: '/svg/users-plus.svg' },
  { label: 'Attendance', route: '/admin/attendance', icon: '/svg/attendence.svg' },
];

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [DatePipe, RouterLink],
  templateUrl: './admin-dashboard.html',
  styleUrl: './admin-dashboard.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminDashboardComponent {
  private readonly dashboardService = inject(AdminDashboardService);
  private readonly document = inject(DOCUMENT);
  private readonly retries = new Subject<void>();

  readonly periods: ChartPeriod[] = ['Monthly', 'Quarterly', 'Yearly'];
  readonly periodCaptions = PERIOD_CAPTIONS;
  readonly quickActions = QUICK_ACTIONS;
  readonly donutRadius = DONUT_RADIUS;
  readonly formatRupees = formatRupees;
  readonly formatCompactRupees = formatCompactRupees;

  readonly dashboard = signal<AdminDashboard | null>(null);
  readonly errorMessage = signal('');
  readonly updatedAt = signal<Date | null>(null);
  readonly activePeriod = signal<ChartPeriod>('Monthly');
  /** Index of the bar under the pointer or focus. */
  readonly hoveredBar = signal<number | null>(null);
  readonly hoveredTone = signal<DonutSegment['tone'] | null>(null);
  readonly hoveredPoint = signal<{ id: StatCard['id']; index: number } | null>(null);

  readonly stats = computed(() => {
    const dashboard = this.dashboard();
    return dashboard ? buildStats(dashboard) : [];
  });
  readonly feeChart = computed(() =>
    buildFeeChart(this.dashboard()?.feeMonths ?? [], this.activePeriod()),
  );
  /** The hovered bar, else the current month, quarter or year. */
  readonly selectedBar = computed(() => {
    const { bars } = this.feeChart();
    return bars[this.hoveredBar() ?? bars.length - 1] ?? null;
  });
  readonly currentFees = computed(() => this.dashboard()?.feeMonths.at(-1) ?? null);
  readonly feeMonthLabel = computed(() => {
    const fees = this.currentFees();
    return fees ? formatMonth(fees.month, { month: 'long' }) : '';
  });
  readonly donut = computed(() => {
    const fees = this.currentFees();
    return fees ? buildDonut(fees) : [];
  });
  /** The hovered segment, else the paid one. */
  readonly selectedSegment = computed(() =>
    this.donut().find(({ tone }) => tone === (this.hoveredTone() ?? 'paid')),
  );

  constructor() {
    const isVisible = () => this.document.visibilityState === 'visible';
    const backgroundRefreshes = merge(
      interval(REFRESH_MS),
      fromEvent(this.document, 'visibilitychange'),
    ).pipe(
      filter(isVisible),
      // Without data the user is looking at the error and retries by hand.
      filter(() => !!this.dashboard()),
      map(() => true),
    );
    merge(this.retries.pipe(map(() => false)), backgroundRefreshes)
      .pipe(
        startWith(false),
        switchMap((isSilent) => this.fetch(isSilent)),
        takeUntilDestroyed(),
      )
      .subscribe(({ data }) => {
        this.dashboard.set(data);
        this.updatedAt.set(new Date());
      });
  }

  retry(): void {
    this.retries.next();
  }

  setPeriod(period: ChartPeriod): void {
    this.hoveredBar.set(null);
    this.activePeriod.set(period);
  }

  complaintMeta({ senderRole, className }: DashboardComplaint): string {
    const role = senderRole && senderRole.charAt(0).toUpperCase() + senderRole.slice(1);
    return [role, className].filter(Boolean).join(' · ');
  }

  complaintStatus(status: DashboardComplaint['status']): string {
    return COMPLAINT_STATUS_LABELS[status] ?? status;
  }

  recipientLabel(target: DashboardAnnouncement['target']): string {
    return RECIPIENT_LABELS[target] ?? target;
  }

  /** A failed background refresh keeps the last figures; "Updated" shows their age. */
  private fetch(isSilent: boolean) {
    if (!isSilent) this.errorMessage.set('');
    return this.dashboardService.getDashboard(isSilent).pipe(
      catchError((error: unknown) => {
        if (!isSilent) {
          this.errorMessage.set(getHttpErrorMessage(error, 'Unable to load the dashboard.'));
        }
        return EMPTY;
      }),
    );
  }
}

function buildStats({ students, teachers, announcements, complaints }: AdminDashboard): StatCard[] {
  return [
    {
      id: 'students',
      label: 'Active Students',
      value: students.total,
      route: '/admin/students',
      tone: 'indigo',
      highlight: students.newThisMonth
        ? `▲ ${students.newThisMonth} new this month`
        : 'No new admissions this month',
      highlightTone: students.newThisMonth ? 'success' : 'neutral',
      note:
        students.presentPercent === null
          ? 'attendance not marked today'
          : `${students.presentPercent}% present today`,
      sparkline: buildSparkline(students.trend, 'students'),
    },
    {
      id: 'teachers',
      label: 'Active Teachers',
      value: teachers.total,
      route: '/admin/teachers',
      tone: 'teal',
      highlight: `${teachers.presentToday} present today`,
      highlightTone: 'teal',
      note: `${teachers.onLeaveToday} on leave`,
      sparkline: buildSparkline(teachers.trend, 'teachers'),
    },
    {
      id: 'announcements',
      label: 'Active Announcements',
      value: announcements.active,
      route: '/admin/announcements',
      tone: 'amber',
      highlight: `${announcements.postedThisWeek} posted this week`,
      highlightTone: 'neutral',
      note: `${announcements.scheduled} scheduled`,
      sparkline: buildSparkline(announcements.trend, 'posted'),
    },
    {
      id: 'complaints',
      label: 'Open Complaints',
      value: complaints.open + complaints.inProgress,
      route: '/admin/complaints',
      tone: 'red',
      highlight: complaints.open ? `${complaints.open} waiting for a response` : 'Nothing waiting',
      highlightTone: complaints.open ? 'danger' : 'success',
      note: `${complaints.inProgress} in progress`,
      sparkline: buildSparkline(complaints.trend, 'received'),
    },
  ];
}
