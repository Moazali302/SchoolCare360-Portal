import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

/** A short coloured label: `<app-badge tone="success">Approved</app-badge>` */
@Component({
  selector: 'app-badge',
  template: `<ng-content />`,
  styleUrl: './badge.scss',
  host: { '[attr.data-tone]': 'tone()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BadgeComponent {
  readonly tone = input<BadgeTone>('neutral');
}
