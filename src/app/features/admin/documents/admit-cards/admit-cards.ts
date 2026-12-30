import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { of } from 'rxjs';
import { AdmitCard, CardSheet } from '@app/core/models/document.model';
import { DocumentsService } from '@app/core/services/documents.service';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { loadable } from '@app/shared/utlis/loadable.util';
import { printPage } from '@app/shared/utlis/print.util';
import { CardChoice, CardFiltersComponent } from '../card-filters/card-filters';
import { DocumentHeadComponent, loadSchoolProfile } from '../document-head/document-head';

/** Admit cards of a class with the date sheet and the seat of each paper. */
@Component({
  selector: 'app-admit-cards',
  imports: [DatePipe, CardFiltersComponent, DocumentHeadComponent, LoadStateComponent],
  templateUrl: './admit-cards.html',
  styleUrl: './admit-cards.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdmitCardsComponent {
  private readonly documentsService = inject(DocumentsService);

  readonly choice = signal<CardChoice | null>(null);
  readonly sheet = loadable<CardSheet<AdmitCard> | null>(() => {
    const choice = this.choice();
    if (!choice) return of(null);
    const { examId, ...query } = choice;
    return this.documentsService.getAdmitCards(examId, query);
  }, 'Unable to load the cards.');
  readonly school = loadSchoolProfile();

  print(): void {
    const sheet = this.sheet.data();
    if (sheet) printPage(`${sheet.examName} ${sheet.className} admit cards`);
  }
}
