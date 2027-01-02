import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { SalarySlip } from '@app/core/models/account.model';
import { SchoolSettingsService } from '@app/core/services/school-settings.service';
import { formatPkr } from '@app/shared/utlis/money.util';

/** A salary slip as a sheet of paper, the same for the office and the teacher. */
@Component({
  selector: 'app-salary-slip',
  imports: [DatePipe],
  templateUrl: './salary-slip.html',
  styleUrl: './salary-slip.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SalarySlipComponent {
  private readonly settingsService = inject(SchoolSettingsService);
  readonly slip = input.required<SalarySlip>();
  readonly logoUrl = signal<string | null>(null);
  private readonly hasLogo = computed(() => this.slip().school.hasLogo);

  protected readonly formatPkr = formatPkr;

  constructor() {
    effect((onCleanup) => {
      if (!this.hasLogo()) return;
      // Untracked: sending a request reads the signal of the loading screen, and
      // following that one would ask for the logo again and again.
      untracked(() => {
        const request = this.settingsService.getLogo().subscribe({
          next: (image) => this.showLogo(image),
          // The slip is complete without it.
          error: () => undefined,
        });
        onCleanup(() => request.unsubscribe());
      });
    });
    inject(DestroyRef).onDestroy(() => this.showLogo(null));
  }

  private showLogo(image: Blob | null): void {
    const previous = this.logoUrl();
    if (previous) URL.revokeObjectURL(previous);
    this.logoUrl.set(image && URL.createObjectURL(image));
  }
}
