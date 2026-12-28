import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** One number of a page's summary, with a short note below it. */
@Component({
  selector: 'app-stat-tile',
  template: `
    <p>{{ label() }}</p>
    <strong>{{ value() }}</strong>
    <small [attr.data-tone]="tone()">{{ note() }}</small>
  `,
  styleUrl: './stat-tile.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatTileComponent {
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  readonly note = input('');
  readonly tone = input<'neutral' | 'success' | 'danger'>('neutral');
}
