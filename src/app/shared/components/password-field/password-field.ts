import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';

/** Puts an eye button on the password input inside it, to show or hide what is typed. */
@Component({
  selector: 'app-password-field',
  template: `
    <ng-content />
    <button
      type="button"
      [attr.aria-label]="isVisible() ? 'Hide password' : 'Show password'"
      (click)="toggle()"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3" />
        @if (isVisible()) {
          <path d="m4 4 16 16" />
        }
      </svg>
    </button>
  `,
  styleUrl: './password-field.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PasswordFieldComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  readonly isVisible = signal(false);

  toggle(): void {
    this.isVisible.update((isVisible) => !isVisible);
    this.host.querySelector('input')!.type = this.isVisible() ? 'text' : 'password';
  }
}
