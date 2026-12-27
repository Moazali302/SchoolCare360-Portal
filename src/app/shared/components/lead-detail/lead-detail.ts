import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

/** What a demo request and a contact message have in common. */
export interface WebsiteLead<S extends string = string> {
  full_name: string;
  school_name: string | null;
  email: string;
  phone: string;
  message?: string | null;
  status: S;
  created_at: string;
}

/** Shows one website form entry in full, with a button for each status it can move to. */
@Component({
  selector: 'app-lead-detail',
  standalone: true,
  imports: [DatePipe],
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

  readonly nextStatuses = computed(() =>
    this.statuses().filter((status) => status !== 'new' && status !== this.lead().status),
  );
}
