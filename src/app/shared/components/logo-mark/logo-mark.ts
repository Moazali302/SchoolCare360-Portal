import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * The SchoolCare360 emblem. It fills its host, so size it with a class where it is used.
 * The ring and cap take the surrounding text colour; the heart and tassel stay gold.
 */
@Component({
  selector: 'app-logo-mark',
  standalone: true,
  template: `
    <svg viewBox="0 0 512 512" fill="none" aria-hidden="true">
      <circle
        cx="256"
        cy="256"
        r="208"
        stroke="currentColor"
        stroke-width="40"
        stroke-linecap="round"
        stroke-dasharray="262 64.726"
        transform="rotate(-126.085 256 256)"
      />
      <path
        d="M256 118 388 177 256 236 124 177Z"
        fill="currentColor"
        stroke="currentColor"
        stroke-width="10"
        stroke-linejoin="round"
      />
      <path
        d="M256 394C198 350 154 314 154 271 154 243 176 226 203 226 229 226 247 242 256 264 265 242 283 226 309 226 336 226 358 243 358 271 358 314 314 350 256 394Z"
        fill="#f6b900"
      />
      <path d="M388 177V250" stroke="#f6b900" stroke-width="13" stroke-linecap="round" />
      <circle cx="388" cy="264" r="17" fill="#f6b900" />
    </svg>
  `,
  styles: `
    :host {
      display: block;
      flex-shrink: 0;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LogoMarkComponent {}
