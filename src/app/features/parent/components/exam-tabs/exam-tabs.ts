import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

/** Switches between the two exam pages. */
@Component({
  selector: 'app-exam-tabs',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav aria-label="Exam pages">
      <a
        routerLink="/parent/exams"
        routerLinkActive="is-active"
        ariaCurrentWhenActive="page"
        [routerLinkActiveOptions]="{ exact: true }"
        >Date sheet</a
      >
      <a
        routerLink="/parent/exams/results"
        routerLinkActive="is-active"
        ariaCurrentWhenActive="page"
        >Results</a
      >
    </nav>
  `,
  styleUrl: './exam-tabs.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExamTabsComponent {}
