import { ChangeDetectionStrategy, Component, inject, linkedSignal, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { allowancesOf } from '@app/core/models/account.model';
import { StaffService } from '@app/core/services/staff.service';
import { BadgeComponent } from '@app/shared/components/badge/badge';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { PaginationComponent } from '@app/shared/components/pagination/pagination';
import {
  SegmentOption,
  SegmentedControlComponent,
} from '@app/shared/components/segmented-control/segmented-control';
import { debounced } from '@app/shared/utlis/debounced.util';
import { loadable } from '@app/shared/utlis/loadable.util';
import { formatPkr } from '@app/shared/utlis/money.util';

type StaffView = 'all' | 'teacher' | 'other' | 'left';

const PAGE_SIZE = 20;
const VIEWS: SegmentOption<StaffView>[] = [
  { value: 'all', label: 'All' },
  { value: 'teacher', label: 'Teachers' },
  { value: 'other', label: 'Other staff' },
  { value: 'left', label: 'Left' },
];

/** Teachers and all other staff, with what each of them earns. */
@Component({
  selector: 'app-staff-listing',
  imports: [
    DatePipe,
    RouterLink,
    BadgeComponent,
    LoadStateComponent,
    PaginationComponent,
    SegmentedControlComponent,
  ],
  templateUrl: './staff-listing.html',
  styleUrl: './staff-listing.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StaffListingComponent {
  private readonly staffService = inject(StaffService);

  readonly views = VIEWS;
  readonly view = signal<StaffView>('all');
  readonly searchText = signal('');
  private readonly search = debounced(this.searchText);
  readonly page = linkedSignal({
    source: () => [this.search(), this.view()],
    computation: () => 1,
  });
  readonly staff = loadable(() => {
    const view = this.view();
    return this.staffService.getAll({
      search: this.search(),
      kind: view === 'teacher' || view === 'other' ? view : '',
      hasLeft: view === 'left' ? 'true' : '',
      page: this.page(),
      limit: PAGE_SIZE,
    });
  }, 'Unable to load the staff.');

  protected readonly formatPkr = formatPkr;
  protected readonly allowancesOf = allowancesOf;
}
