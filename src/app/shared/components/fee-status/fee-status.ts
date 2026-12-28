import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { FEE_STATUS_LABELS, FeeStatus } from '@app/core/models/fee.model';

/** The status of a fee as a coloured label. */
@Component({
  selector: 'app-fee-status',
  template: `{{ label() }}`,
  styleUrl: './fee-status.scss',
  host: { '[attr.data-status]': 'status()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FeeStatusComponent {
  readonly status = input.required<FeeStatus>();
  readonly label = computed(() => FEE_STATUS_LABELS[this.status()]);
}
