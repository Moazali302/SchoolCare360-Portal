import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ExamSeatingService } from '@app/core/services/exam-seating.service';
import { SubstitutionsService } from '@app/core/services/substitutions.service';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { toDateKey } from '@app/shared/utlis/date.util';
import { loadable } from '@app/shared/utlis/loadable.util';

/** Classes the teacher takes for a colleague, and exam rooms to watch. */
@Component({
  selector: 'app-teacher-duties',
  imports: [DatePipe, RouterLink, LoadStateComponent],
  templateUrl: './teacher-duties.html',
  styleUrl: './teacher-duties.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeacherDutiesComponent {
  private readonly substitutionsService = inject(SubstitutionsService);
  private readonly seatingService = inject(ExamSeatingService);

  readonly today = toDateKey(new Date());
  readonly substitutions = loadable(
    () => this.substitutionsService.getMine(),
    'Unable to load your substitutions.',
  );
  readonly examDuties = loadable(
    () => this.seatingService.getMyDuties(),
    'Unable to load your exam duties.',
  );
}
