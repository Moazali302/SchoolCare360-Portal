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
  buildDonut,
  buildFeeChart,
  formatBarAmount,
  formatCompactRupees,
  formatMonth,
  formatRupees,
} from './dashboard-charts.util';

type Tone = 'blue' | 'teal' | 'amber' | 'red' | 'green' | 'grey';

interface StatCard {
  id: 'students' | 'teachers' | 'announcements' | 'complaints';
  label: string;
  value: number;
  route: string;
  tone: Tone;
  /** SVG path data. */
  icon: string;
  badge: string;
  badgeTone: Tone;
  caption: string;
  /** One entry per segment; true when filled. */
  meter: boolean[];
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

const ICONS = {
  graduation: 'M22 10 12 5 2 10l10 5 10-5zM6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5M22 10v6',
  userPlus:
    'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM19 8v6M22 11h-6',
  megaphone: 'm3 11 18-5v12L3 14v-3zM11.6 16.8a3 3 0 1 1-5.8-1.6',
  warning: 'M12 4 2.5 20h19L12 4zM12 10v4M12 17v.01',
  cash: 'M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM6 12h.01M18 12h.01',
  calendar:
    'M8 2v4M16 2v4M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM3 10h18',
  checklist:
    'M9 3h6v4H9zM15 5h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h3M9 14l2 2 4-4',
};

const QUICK_ACTIONS: { label: string; description: string; route: string; icon: string; tone: Tone }[] = [
  { label: 'Collect fee', description: 'Record a payment', route: '/admin/fees', icon: ICONS.cash, tone: 'blue' },
  { label: 'Create schedule', description: 'Plan a timetable', route: '/admin/schedule/create', icon: ICONS.calendar, tone: 'amber' },
  { label: 'Add teacher', description: 'New staff member', route: '/admin/teachers/add', icon: ICONS.userPlus, tone: 'teal' },
  { label: 'Attendance', description: 'Mark today', route: '/admin/attendance', icon: ICONS.checklist, tone: 'red' },
];

const MAX_METER_SEGMENTS = 8;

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
  readonly formatBarAmount = formatBarAmount;
  readonly formatRupees = formatRupees;
  readonly formatCompactRupees = formatCompactRupees;

  readonly dashboard = signal<AdminDashboard | null>(null);
  readonly errorMessage = signal('');
  readonly updatedAt = signal<Date | null>(null);
  readonly activePeriod = signal<ChartPeriod>('Monthly');
  /** Index of the bar under the pointer or focus. */
  readonly hoveredBar = signal<number | null>(null);
  readonly hoveredTone = signal<DonutSegment['tone'] | null>(null);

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
  readonly isFullyCollected = computed(() => {
    const fees = this.currentFees();
    return !!fees && fees.collected > 0 && fees.pending === 0;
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
  const openComplaints = complaints.open + complaints.inProgress;
  const isTeacherAttendancePending =
    teachers.total > 0 && teachers.presentToday + teachers.onLeaveToday === 0;
  return [
    {
      id: 'students',
      label: 'Active Students',
      value: students.total,
      route: '/admin/students',
      tone: 'blue',
      icon: ICONS.graduation,
      badge: students.newThisMonth ? `▲ ${students.newThisMonth} new this month` : '0 new this month',
      badgeTone: students.newThisMonth ? 'green' : 'grey',
      caption:
        students.presentPercent === null
          ? 'Attendance not marked today'
          : `${students.presentPercent}% present today`,
      meter: buildMeter(students.total, (students.presentPercent ?? 0) / 100),
    },
    {
      id: 'teachers',
      label: 'Active Teachers',
      value: teachers.total,
      route: '/admin/teachers',
      tone: 'teal',
      icon: ICONS.userPlus,
      badge: `${teachers.onLeaveToday} on leave`,
      badgeTone: 'blue',
      caption: `${teachers.presentToday} present today${isTeacherAttendancePending ? ' · attendance pending' : ''}`,
      meter: buildMeter(teachers.total, teachers.presentToday / teachers.total),
    },
    {
      id: 'announcements',
      label: 'Active Announcements',
      value: announcements.active,
      route: '/admin/announcements',
      tone: 'amber',
      icon: ICONS.megaphone,
      badge: `${announcements.scheduled} scheduled`,
      badgeTone: 'amber',
      caption: `${announcements.postedThisWeek} posted this week`,
      meter: buildMeter(announcements.active, 1),
    },
    {
      id: 'complaints',
      label: 'Open Complaints',
      value: openComplaints,
      route: '/admin/complaints',
      tone: 'red',
      icon: ICONS.warning,
      badge: `${complaints.open} waiting`,
      badgeTone: complaints.open ? 'red' : 'green',
      caption: complaints.open
        ? `${complaints.open} waiting for a response · ${complaints.inProgress} in progress`
        : `Nothing waiting · ${complaints.inProgress} in progress`,
      meter: buildMeter(openComplaints, 1),
    },
  ];
}

/** One segment per item up to the maximum, then in proportion. No items give one empty segment. */
function buildMeter(total: number, share: number): boolean[] {
  if (!total) return [false];
  const length = Math.min(total, MAX_METER_SEGMENTS);
  const filled = share > 0 ? Math.max(Math.round(share * length), 1) : 0;
  return Array.from({ length }, (_, index) => index < filled);
}
