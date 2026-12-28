import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

const VISIBLE_PAGES = 5;

/** "Showing 21 to 40 of 95" with page buttons around the current page. */
@Component({
  selector: 'app-pagination',
  templateUrl: './pagination.html',
  styleUrl: './pagination.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginationComponent {
  readonly page = input.required<number>();
  readonly limit = input.required<number>();
  readonly total = input.required<number>();
  readonly isDisabled = input(false);
  readonly pageChange = output<number>();

  readonly totalPages = computed(() => Math.ceil(this.total() / this.limit()));
  readonly first = computed(() => (this.total() ? (this.page() - 1) * this.limit() + 1 : 0));
  readonly last = computed(() => Math.min(this.page() * this.limit(), this.total()));
  readonly pages = computed(() => {
    const count = Math.min(VISIBLE_PAGES, this.totalPages());
    const start = Math.max(1, Math.min(this.page() - 2, this.totalPages() - count + 1));
    return Array.from({ length: count }, (_, index) => start + index);
  });
}
