import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FamilySuggestion } from '@app/core/models/family.model';
import { FamiliesService } from '@app/core/services/families.service';
import { ToastService } from '@app/core/services/toast.service';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { PaginationComponent } from '@app/shared/components/pagination/pagination';
import { createAction } from '@app/shared/utlis/action.util';
import { debounced } from '@app/shared/utlis/debounced.util';
import { loadable } from '@app/shared/utlis/loadable.util';
import { formatPkr } from '@app/shared/utlis/money.util';

const PAGE_SIZE = 20;
const SUGGESTIONS_SHOWN = 5;

/** Brothers and sisters on one account, with what the family owes together. */
@Component({
  selector: 'app-family-listing',
  imports: [RouterLink, LoadStateComponent, PaginationComponent],
  templateUrl: './family-listing.html',
  styleUrl: './family-listing.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FamilyListingComponent {
  private readonly familiesService = inject(FamiliesService);
  private readonly toaster = inject(ToastService);
  private readonly router = inject(Router);

  readonly searchText = signal('');
  readonly search = debounced(this.searchText);
  readonly page = linkedSignal({ source: this.search, computation: () => 1 });
  readonly families = loadable(
    () =>
      this.familiesService.getAll({ search: this.search(), page: this.page(), limit: PAGE_SIZE }),
    'Unable to load the families.',
  );
  readonly suggestions = loadable(
    () => this.familiesService.getSuggestions(),
    'Unable to look for brothers and sisters.',
  );
  readonly isShowingAll = signal(false);
  readonly shownSuggestions = computed(() => {
    const all = this.suggestions.data() ?? [];
    return this.isShowingAll() ? all : all.slice(0, SUGGESTIONS_SHOWN);
  });
  readonly creating = createAction();

  protected readonly formatPkr = formatPkr;

  open(id: number): void {
    void this.router.navigate(['/admin/families', id]);
  }

  create({ guardianName, phone, students }: FamilySuggestion): void {
    this.creating.run(
      this.familiesService.create({
        guardianName,
        phone,
        address: '',
        studentIds: students.map(({ id }) => id),
      }),
      ({ id }) => {
        this.toaster.success('Family account created.');
        this.open(id);
      },
    );
  }
}
