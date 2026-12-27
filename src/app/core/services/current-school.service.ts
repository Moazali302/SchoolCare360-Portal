import { Injectable, signal } from '@angular/core';

/** School of the logged-in user, shared by the header and the settings page. */
@Injectable({ providedIn: 'root' })
export class CurrentSchoolService {
  /** Null until loaded, and for users without a school. */
  readonly name = signal<string | null>(null);
}
