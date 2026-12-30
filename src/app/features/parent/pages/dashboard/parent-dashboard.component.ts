import { DatePipe, formatDate } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StudentPortalService } from '@app/core/services/student-portal.service';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { toDateKey } from '@app/shared/utlis/date.util';
import { loadable } from '@app/shared/utlis/loadable.util';
import { formatPkr } from '@app/shared/utlis/money.util';
import { FamilyCardComponent } from '../../components/family-card/family-card';
import { StatTileComponent } from '../../components/stat-tile/stat-tile';
import { attendanceStat } from '../attendance/attendance.util';

/** The student's day at a glance. */
@Component({
  selector: 'app-parent-dashboard',
  imports: [DatePipe, RouterLink, FamilyCardComponent, LoadStateComponent, StatTileComponent],
  templateUrl: './parent-dashboard.component.html',
  styleUrl: './parent-dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ParentDashboardComponent {
  private readonly portal = inject(StudentPortalService);

  readonly dashboard = loadable(() => this.portal.getDashboard(), 'Unable to load your dashboard.');
  readonly firstName = computed(() => this.dashboard.data()?.name.split(' ')[0] ?? '');
  readonly feeNote = computed(() => {
    const fee = this.dashboard.data()?.fee;
    if (!fee?.amount || !fee.dueDate) return 'Nothing to pay';
    return `${fee.isOverdue ? 'Was due' : 'Due'} ${formatDate(fee.dueDate, 'MMMM d', 'en-US')}`;
  });

  protected readonly attendanceStat = attendanceStat;
  protected readonly formatPkr = formatPkr;

  isToday(publishedAt: string): boolean {
    return toDateKey(new Date(publishedAt)) === toDateKey(new Date());
  }
}
