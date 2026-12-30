import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CERTIFICATE_TITLES } from '@app/core/models/document.model';
import { DocumentsService } from '@app/core/services/documents.service';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { loadable } from '@app/shared/utlis/loadable.util';
import { printPage } from '@app/shared/utlis/print.util';
import { classTitle } from '@app/shared/utlis/class-title.util';
import { DocumentHeadComponent, loadSchoolProfile } from '../document-head/document-head';

/** One issued certificate, ready to print. */
@Component({
  selector: 'app-certificate-print',
  imports: [DatePipe, RouterLink, DocumentHeadComponent, LoadStateComponent],
  templateUrl: './certificate-print.html',
  styleUrl: './certificate-print.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CertificatePrintComponent {
  private readonly documentsService = inject(DocumentsService);
  private readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));

  readonly titles = CERTIFICATE_TITLES;
  readonly certificate = loadable(
    () => this.documentsService.getCertificate(this.id),
    'Unable to load this certificate.',
  );
  readonly school = loadSchoolProfile();
  /** "son of", with the words that go with it. */
  readonly words = computed(() => {
    switch (this.certificate.data()?.data.gender) {
      case 'male':
        return { child: 'son of', his: 'his', him: 'him' };
      case 'female':
        return { child: 'daughter of', his: 'her', him: 'her' };
      default:
        return { child: 'child of', his: 'their', him: 'them' };
    }
  });

  protected readonly classTitle = classTitle;

  print(): void {
    const certificate = this.certificate.data();
    if (certificate) printPage(`${certificate.number} ${certificate.data.studentName}`);
  }
}
