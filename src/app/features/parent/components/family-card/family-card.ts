import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { AuthService } from '@app/core/auth/auth.service';
import { StudentPortalService } from '@app/core/services/student-portal.service';
import { createAction } from '@app/shared/utlis/action.util';
import { loadable } from '@app/shared/utlis/loadable.util';
import { formatPkr } from '@app/shared/utlis/money.util';

/** Brothers and sisters of the family account, to switch to without a new login. */
@Component({
  selector: 'app-family-card',
  template: `
    @if (members().length > 1) {
      <section class="card">
        <div class="card__head">
          <h2>Your family</h2>
          @if (balance()) {
            <span>{{ formatPkr(balance()) }} to pay together</span>
          }
        </div>
        <ul>
          @for (member of members(); track member.id) {
            <li>
              <div>
                <strong>{{ member.name }}</strong>
                <small>
                  {{ member.className ?? 'No class' }},
                  {{ member.balance ? formatPkr(member.balance) + ' to pay' : 'nothing to pay' }}
                </small>
              </div>
              @if (member.isCurrent) {
                <span>Open now</span>
              } @else {
                <button
                  type="button"
                  class="btn btn--sm"
                  [disabled]="switching.isBusy()"
                  [attr.aria-label]="'Open the portal of ' + member.name"
                  (click)="open(member.id)"
                >
                  Open
                </button>
              }
            </li>
          }
        </ul>
      </section>
    }
  `,
  styleUrl: './family-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FamilyCardComponent {
  private readonly portal = inject(StudentPortalService);
  private readonly authService = inject(AuthService);

  private readonly family = loadable(() => this.portal.getFamily(), 'Unable to load your family.');
  readonly members = computed(() => this.family.data() ?? []);
  readonly balance = computed(() => this.members().reduce((sum, { balance }) => sum + balance, 0));
  readonly switching = createAction();

  protected readonly formatPkr = formatPkr;

  open(studentId: string): void {
    this.switching.run(this.authService.switchChild(studentId), () =>
      // A full load, so that nothing of the other child stays on screen.
      window.location.assign('/parent/dashboard'),
    );
  }
}
