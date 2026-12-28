import { Injectable, signal } from '@angular/core';

/** What the logged-in user changed about themselves; the header shows it at once. */
@Injectable({ providedIn: 'root' })
export class CurrentUserService {
  readonly changes = signal<{ name?: string; email?: string }>({});
}
