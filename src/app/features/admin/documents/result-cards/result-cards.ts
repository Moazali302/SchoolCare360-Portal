import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { of } from 'rxjs';
import { ResultCardSheet } from '@app/core/models/document.model';
import { DocumentsService } from '@app/core/services/documents.service';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { loadable } from '@app/shared/utlis/loadable.util';
import { printPage } from '@app/shared/utlis/print.util';
import { ordinal } from '../../../parent/pages/exams/exams.util';
import { CardChoice, CardFiltersComponent } from '../card-filters/card-filters';
import { DocumentHeadComponent, loadSchoolProfile } from '../document-head/document-head';

/** Result cards of a class with the approved marks and positions. */
@Component({
  selector: 'app-result-cards',
  imports: [DatePipe, CardFiltersComponent, DocumentHeadComponent, LoadStateComponent],
  templateUrl: './result-cards.html',
  styleUrl: './result-cards.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResultCardsComponent {
  private readonly documentsService = inject(DocumentsService);

  readonly choice = signal<CardChoice | null>(null);
  readonly sheet = loadable<ResultCardSheet | null>(() => {
    const choice = this.choice();
    if (!choice) return of(null);
    const { examId, ...query } = choice;
    return this.documentsService.getResultCards(examId, query);
  }, 'Unable to load the cards.');
  readonly school = loadSchoolProfile();
  readonly today = new Date();

  protected readonly ordinal = ordinal;

  print(): void {
    const sheet = this.sheet.data();
    if (sheet) printPage(`${sheet.examName} ${sheet.className} result cards`);
  }
}
