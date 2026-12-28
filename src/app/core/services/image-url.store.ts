import { signal } from '@angular/core';
import { Observable, Subscription } from 'rxjs';

/** An image behind the login, shared by the header and a settings page. */
export abstract class ImageUrlStore {
  private readonly currentUrl = signal<string | null>(null);
  private request?: Subscription;

  /** Null while there is no image; the initials are shown then. */
  readonly url = this.currentUrl.asReadonly();

  /** Completes without a value when there is no image. */
  protected abstract fetch(): Observable<Blob>;

  load(): void {
    this.request?.unsubscribe();
    this.request = this.fetch().subscribe({
      next: (image) => this.set(image),
      error: () => undefined,
    });
  }

  set(image: Blob | null): void {
    // A load still running would bring back the previous image.
    this.request?.unsubscribe();
    const previous = this.currentUrl();
    if (previous) URL.revokeObjectURL(previous);
    this.currentUrl.set(image && URL.createObjectURL(image));
  }
}
