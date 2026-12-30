import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { map } from 'rxjs';
import { SchoolLogoService } from '@app/core/services/school-logo.service';
import { SchoolSettingsService } from '@app/core/services/school-settings.service';
import { loadable } from '@app/shared/utlis/loadable.util';
import { SchoolProfile } from '@app/core/models/school-settings.model';

/** The letterhead of everything the school prints: logo, name, address and a title. */
@Component({
  selector: 'app-document-head',
  template: `
    @if (logoUrl(); as url) {
      <img [src]="url" alt="" />
    }
    <div>
      <strong>{{ school()?.schoolName }}</strong>
      <p>{{ address() }}</p>
    </div>
    <h2>{{ heading() }}</h2>
  `,
  styleUrl: './document-head.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DocumentHeadComponent {
  readonly heading = input.required<string>();
  readonly school = input.required<SchoolProfile | null>();
  readonly logoUrl = inject(SchoolLogoService).url;

  address(): string {
    const school = this.school();
    return [school?.address, school?.city, school?.phone].filter(Boolean).join(', ');
  }
}

/** The school for the letterhead, loaded once per page. Call it where `inject` works. */
export function loadSchoolProfile() {
  const settings = inject(SchoolSettingsService);
  return loadable(
    () => settings.getProfile().pipe(map(({ data }) => data)),
    'Unable to load the school details.',
  );
}
