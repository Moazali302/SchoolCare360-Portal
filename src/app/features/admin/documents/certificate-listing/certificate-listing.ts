import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { of } from 'rxjs';
import {
  CERTIFICATE_TEXT_MAX_LENGTH,
  CERTIFICATE_TITLES,
  Certificate,
  CertificateType,
  LeftStatus,
} from '@app/core/models/document.model';
import { DocumentsService } from '@app/core/services/documents.service';
import { BadgeComponent } from '@app/shared/components/badge/badge';
import { ConfirmDialogComponent } from '@app/shared/components/confirm-dialog/confirm-dialog';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { PaginationComponent } from '@app/shared/components/pagination/pagination';
import { createAction } from '@app/shared/utlis/action.util';
import { toDateKey } from '@app/shared/utlis/date.util';
import { debounced } from '@app/shared/utlis/debounced.util';
import { loadable } from '@app/shared/utlis/loadable.util';
import { formatPkr } from '@app/shared/utlis/money.util';
import { StudentPickerComponent } from '../../student-picker/student-picker';

const PAGE_SIZE = 15;

/** Issues certificates of one type (route data `type`) and lists the issued ones. */
@Component({
  selector: 'app-certificate-listing',
  imports: [
    DatePipe,
    FormsModule,
    RouterLink,
    BadgeComponent,
    ConfirmDialogComponent,
    LoadStateComponent,
    PaginationComponent,
    StudentPickerComponent,
  ],
  templateUrl: './certificate-listing.html',
  styleUrl: './certificate-listing.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CertificateListingComponent {
  private readonly documentsService = inject(DocumentsService);
  private readonly router = inject(Router);

  readonly type = inject(ActivatedRoute).snapshot.data['type'] as CertificateType;
  readonly title = CERTIFICATE_TITLES[this.type];
  readonly isLeaving = this.type === 'leaving';
  readonly textMaxLength = CERTIFICATE_TEXT_MAX_LENGTH;
  readonly conducts = ['Excellent', 'Very good', 'Good', 'Satisfactory'];
  readonly reasons = [
    'Completed the class',
    'Family is moving to another city',
    "At the parent's request",
    'Joining another school',
  ];
  readonly today = toDateKey(new Date());

  readonly classId = signal('');
  readonly studentId = signal('');
  readonly issueDate = signal(this.today);
  readonly leavingDate = signal(this.today);
  readonly conduct = signal('Good');
  readonly reason = signal('');
  readonly remarks = signal('');
  /** Empty leaves the student enrolled. */
  readonly studentStatus = signal<LeftStatus | ''>('');
  readonly issuing = createAction();
  /** Only a leaving certificate asks about unpaid fees. */
  readonly dues = loadable<{ bills: number; amount: number } | null>(() => {
    const studentId = this.studentId();
    return this.isLeaving && studentId ? this.documentsService.getStudentDues(studentId) : of(null);
  }, 'Unable to check the unpaid fees.');

  readonly problem = computed(() => {
    if (!this.studentId()) return 'Choose a student.';
    if (!this.issueDate()) return 'Choose the date of issue.';
    if (!this.conduct().trim()) return 'Enter the conduct.';
    if (this.isLeaving && !this.leavingDate()) return 'Choose the leaving date.';
    if (this.isLeaving && !this.reason().trim()) return 'Enter the reason for leaving.';
    return '';
  });

  readonly searchText = signal('');
  readonly search = debounced(this.searchText);
  readonly page = linkedSignal({ source: this.search, computation: () => 1 });
  readonly certificates = loadable(
    () =>
      this.documentsService.getCertificates({
        type: this.type,
        search: this.search(),
        page: this.page(),
        limit: PAGE_SIZE,
      }),
    'Unable to load the certificates.',
  );
  readonly cancelling = signal<Certificate | null>(null);
  readonly savingCancel = createAction();

  protected readonly formatPkr = formatPkr;

  issue(): void {
    if (this.problem()) return;
    const remarks = this.remarks().trim();
    const studentStatus = this.studentStatus();
    this.issuing.run(
      this.documentsService.issue({
        type: this.type,
        studentId: this.studentId(),
        issueDate: this.issueDate(),
        conduct: this.conduct().trim(),
        ...(remarks ? { remarks } : {}),
        ...(this.isLeaving
          ? {
              leavingDate: this.leavingDate(),
              reason: this.reason().trim(),
              ...(studentStatus ? { studentStatus } : {}),
            }
          : {}),
      }),
      ({ id }) => void this.router.navigate(['/admin/documents/certificates', id]),
    );
  }

  cancel(certificate: Certificate): void {
    this.savingCancel.run(this.documentsService.cancel(certificate.id), () => {
      this.cancelling.set(null);
      this.certificates.load();
    });
  }
}
