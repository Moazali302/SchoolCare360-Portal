import { A11yModule } from '@angular/cdk/a11y';
import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { initials } from '@app/features/teacher/pages/attendance/teacher-attendance.utils';
import { LEAD_STATUS_COLORS } from './lead-status';

/** What demo requests, contact messages and reviews have in common. */
export interface WebsiteLead<S extends string = string> {
  full_name: string;
  school_name: string | null;
  email: string;
  phone: string;
  message?: string | null;
  /** Reviews only: 1 to 5 stars. */
  rating?: number;
  status: S;
  created_at: string;
}

/** Shows one website form entry in full, with a button for each status it can move to. */
@Component({
  selector: 'app-lead-detail',
  standalone: true,
  imports: [A11yModule, DatePipe],
  templateUrl: './lead-detail.html',
  styleUrl: './lead-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'closed.emit()' },
})
export class LeadDetailComponent<S extends string = string> {
  readonly lead = input.required<WebsiteLead<S>>();
  readonly heading = input.required<string>();
  readonly statuses = input.required<readonly S[]>();

  readonly closed = output<void>();
  readonly statusSelected = output<S>();

  readonly initials = initials;
  readonly statusColor = computed(
    () => LEAD_STATUS_COLORS[this.lead().status] ?? LEAD_STATUS_COLORS['closed'],
  );
  readonly nextStatuses = computed(() =>
    this.statuses().filter((status) => status !== 'new' && status !== this.lead().status),
  );
  /** The usual next step; turning a lead down is never suggested. */
  readonly mainStatus = computed(() =>
    this.nextStatuses().find((status) => status !== 'rejected' && status !== 'closed'),
  );
}
