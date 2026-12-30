import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import {
  ADMISSION_NAME_MAX_LENGTH,
  ADMISSION_NOTE_MAX_LENGTH,
  ADMISSION_SOURCE_LABELS,
  AdmissionSource,
} from '@app/core/models/admission.model';
import { AdminStudentsService } from '@app/core/services/admin-students.service';
import { AdmissionsService } from '@app/core/services/admissions.service';
import { ToastService } from '@app/core/services/toast.service';
import { isPakistanMobile, toInternationalPhone } from '@app/core/utils/pakistan-phone.util';
import { createAction } from '@app/shared/utlis/action.util';
import { toDateKey } from '@app/shared/utlis/date.util';
import { FeeOption, loadClassOptions } from '../../fees/fees.util';

/** Writes down who asked about an admission, or edits it when the route has an `id`. */
@Component({
  selector: 'app-admission-form',
  imports: [FormsModule, RouterLink],
  templateUrl: './admission-form.html',
  styleUrl: './admission-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdmissionFormComponent {
  private readonly admissionsService = inject(AdmissionsService);
  private readonly toaster = inject(ToastService);
  private readonly router = inject(Router);

  /** Null while adding a new inquiry. */
  readonly inquiryId = Number(inject(ActivatedRoute).snapshot.paramMap.get('id')) || null;
  readonly nameMaxLength = ADMISSION_NAME_MAX_LENGTH;
  readonly noteMaxLength = ADMISSION_NOTE_MAX_LENGTH;
  readonly sources = Object.entries(ADMISSION_SOURCE_LABELS);
  readonly today = toDateKey(new Date());
  readonly classes = toSignal(
    loadClassOptions(inject(AdminStudentsService)).pipe(catchError(() => of<FeeOption[]>([]))),
    { initialValue: [] },
  );

  readonly studentName = signal('');
  readonly guardianName = signal('');
  readonly phone = signal('');
  readonly classId = signal('');
  readonly previousSchool = signal('');
  readonly source = signal<AdmissionSource>('walk_in');
  readonly nextFollowUp = signal('');
  readonly note = signal('');
  readonly loading = createAction();
  readonly saving = createAction();

  /** What still has to be filled in; empty when it can be saved. */
  readonly problem = computed(() => {
    if (this.studentName().trim().length < 2) return "Enter the child's name.";
    if (this.guardianName().trim().length < 2) return "Enter the parent's name.";
    if (!isPakistanMobile(this.phone())) return 'Enter a mobile number, such as 0300-1234567.';
    if (this.nextFollowUp() && this.nextFollowUp() < this.today) {
      return 'The next call cannot be in the past.';
    }
    return '';
  });

  constructor() {
    if (this.inquiryId) {
      this.loading.run(this.admissionsService.get(this.inquiryId), (inquiry) => {
        this.studentName.set(inquiry.studentName);
        this.guardianName.set(inquiry.guardianName);
        this.phone.set(inquiry.phone);
        this.classId.set(inquiry.classId ?? '');
        this.previousSchool.set(inquiry.previousSchool ?? '');
        this.source.set(inquiry.source);
      });
    }
  }

  save(): void {
    if (this.problem() || this.loading.isBusy()) return;
    const payload = {
      studentName: this.studentName().trim(),
      guardianName: this.guardianName().trim(),
      phone: toInternationalPhone(this.phone()),
      ...(this.classId() ? { classId: this.classId() } : {}),
      previousSchool: this.previousSchool().trim(),
      source: this.source(),
    };
    this.saving.run(
      this.inquiryId
        ? this.admissionsService.update(this.inquiryId, payload)
        : this.admissionsService.create({
            ...payload,
            ...(this.nextFollowUp() ? { nextFollowUp: this.nextFollowUp() } : {}),
            note: this.note().trim(),
          }),
      () => {
        this.toaster.success('Inquiry saved.');
        void this.router.navigate(['/admin/admissions']);
      },
    );
  }
}
