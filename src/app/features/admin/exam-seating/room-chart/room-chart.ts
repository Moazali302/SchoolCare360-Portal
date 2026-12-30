import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { RoomSeat } from '@app/core/models/exam-seating.model';
import { ExamSeatingService } from '@app/core/services/exam-seating.service';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { loadable } from '@app/shared/utlis/loadable.util';
import { printPage } from '@app/shared/utlis/print.util';
import {
  DocumentHeadComponent,
  loadSchoolProfile,
} from '../../documents/document-head/document-head';

/** Who sits where in one room, to hang on its door. `?exam&date&time&room` */
@Component({
  selector: 'app-room-chart',
  imports: [DatePipe, RouterLink, DocumentHeadComponent, LoadStateComponent],
  templateUrl: './room-chart.html',
  styleUrl: './room-chart.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoomChartComponent {
  private readonly seatingService = inject(ExamSeatingService);
  private readonly params = inject(ActivatedRoute).snapshot.queryParamMap;

  readonly chart = loadable(
    () =>
      this.seatingService.getChart(Number(this.params.get('exam')), {
        date: this.params.get('date') ?? '',
        startTime: this.params.get('time') ?? '',
        roomId: Number(this.params.get('room')),
      }),
    'Unable to load the seat chart.',
  );
  readonly school = loadSchoolProfile();
  /** Seat 1 is in the front row at the left; empty seats are null. */
  readonly rows = computed(() => {
    const chart = this.chart.data();
    if (!chart) return [];
    const { rows, columns } = chart.room;
    const bySeat = new Map(chart.seats.map((seat) => [seat.seatNo, seat]));
    return Array.from({ length: rows }, (_, row) =>
      Array.from({ length: columns }, (_, column) => {
        const seatNo = row * columns + column + 1;
        return { seatNo, seat: bySeat.get(seatNo) ?? null };
      }),
    ).filter((row) => row.some(({ seat }) => seat));
  });
  /** "8-A Mathematics: 14" */
  readonly papers = computed(() => {
    const counts = new Map<string, number>();
    for (const { className, subject } of this.chart.data()?.seats ?? ([] as RoomSeat[])) {
      const paper = `${className} ${subject}`;
      counts.set(paper, (counts.get(paper) ?? 0) + 1);
    }
    return [...counts].map(([paper, students]) => `${paper}: ${students}`);
  });

  print(): void {
    const chart = this.chart.data();
    if (chart) printPage(`${chart.examName} ${chart.date} ${chart.room.name}`);
  }
}
