import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Loadable } from '@app/shared/utlis/loadable.util';

/** Stands in for data that is loading or could not be loaded, with a way to try again. */
@Component({
  selector: 'app-load-state',
  template: `
    @if (source().error(); as error) {
      <p role="alert">{{ error }}</p>
      <button type="button" (click)="source().load()">Try again</button>
    } @else {
      <p role="status">Loading {{ what() }}…</p>
    }
  `,
  styleUrl: './load-state.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoadStateComponent {
  readonly source = input.required<Loadable<unknown>>();
  /** "your fees" */
  readonly what = input.required<string>();
}
