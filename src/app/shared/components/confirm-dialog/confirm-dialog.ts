import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { A11yModule } from '@angular/cdk/a11y';

/** Asks before an action runs. The question or a small form is projected as content. */
@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [A11yModule],
  templateUrl: './confirm-dialog.html',
  styleUrl: './confirm-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialogComponent {
  readonly heading = input.required<string>();
  readonly confirmLabel = input.required<string>();
  readonly isDanger = input(false);
  /** The action is running: both buttons are blocked. */
  readonly isBusy = input(false);
  /** Shown on the confirm button while the action is running. */
  readonly busyLabel = input('Saving…');
  readonly canConfirm = input(true);

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  cancel(): void {
    if (!this.isBusy()) this.cancelled.emit();
  }
}
