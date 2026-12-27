import { Directive, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { isInteractiveClick } from '../utlis/row-click.util';

/**
 * Opens a page when a row of a plain table is clicked. The row should still
 * have a real link or menu to the same page for keyboard users.
 */
@Directive({
  selector: 'tr[appRowLink]',
  standalone: true,
  host: { class: 'th-clickable-row', '(click)': 'open($event)' },
})
export class RowLinkDirective {
  readonly appRowLink = input.required<readonly unknown[]>();
  private readonly router = inject(Router);

  open(event: Event): void {
    // Selecting text to copy it also ends in a click.
    if (isInteractiveClick(event) || getSelection()?.toString()) return;
    void this.router.navigate(this.appRowLink());
  }
}
