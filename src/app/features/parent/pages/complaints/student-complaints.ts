import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { COMPLAINT_STATUS_LABELS, ComplaintState } from '@app/core/models/Complaint.model';
import { ComplaintsService } from '@app/core/services/complaint.service';
import { BadgeComponent } from '@app/shared/components/badge/badge';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { PaginationComponent } from '@app/shared/components/pagination/pagination';
import {
  SegmentOption,
  SegmentedControlComponent,
} from '@app/shared/components/segmented-control/segmented-control';
import { loadable } from '@app/shared/utlis/loadable.util';
import { COMPLAINT_STATUS_TONES } from '@app/shared/utlis/status-tone.util';
import { ComplaintFormComponent } from './complaint-form';

type Filter = ComplaintState | 'all';

const PAGE_SIZE = 10;

/** The student's complaints and a form for a new one. */
@Component({
  selector: 'app-student-complaints',
  imports: [
    DatePipe,
    RouterLink,
    BadgeComponent,
    ComplaintFormComponent,
    LoadStateComponent,
    PaginationComponent,
    SegmentedControlComponent,
  ],
  templateUrl: './student-complaints.html',
  styleUrl: './student-complaints.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudentComplaintsComponent {
  private readonly complaints = inject(ComplaintsService);

  readonly filter = signal<Filter>('all');
  readonly page = signal(1);
  readonly list = loadable(() => {
    const filter = this.filter();
    return this.complaints
      .getMyComplaints({
        page: this.page(),
        limit: PAGE_SIZE,
        state: filter === 'all' ? undefined : filter,
      })
      .pipe(map(({ data }) => data));
  }, 'Unable to load your complaints.');

  protected readonly filters: SegmentOption<Filter>[] = [
    { value: 'all', label: 'All' },
    { value: 'open', label: 'Open' },
    { value: 'finished', label: 'Resolved' },
  ];
  protected readonly statusLabels = COMPLAINT_STATUS_LABELS;
  protected readonly statusTones = COMPLAINT_STATUS_TONES;

  setFilter(filter: Filter): void {
    this.filter.set(filter);
    this.page.set(1);
  }

  /** The new complaint is the first one of the whole list. */
  onSent(): void {
    this.setFilter('all');
    this.list.load();
  }
}
