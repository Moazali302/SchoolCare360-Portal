import { Component } from '@angular/core';
import { ICellRendererAngularComp } from 'ag-grid-angular';
import { ICellRendererParams } from 'ag-grid-community';

/** Lowest percentages for a green and an amber bar; anything below is red. */
export interface ProgressCellParams extends ICellRendererParams {
  goodFrom?: number;
  fairFrom?: number;
}

/** Percentage with a coloured bar for AG Grid; shows a dash when there is no value. */
@Component({
  selector: 'app-progress-cell',
  standalone: true,
  template: `
    @if (value === null) {
      —
    } @else {
      <div class="progress-cell" [attr.data-tone]="tone">
        <strong>{{ value }}%</strong>
        <progress max="100" [value]="value" aria-hidden="true"></progress>
      </div>
    }
  `,
  styles: [
    `
      .progress-cell {
        --tone: #a62b1f;
        display: inline-flex;
        align-items: center;
        gap: 10px;
      }
      .progress-cell[data-tone='good'] {
        --tone: #17693f;
      }
      .progress-cell[data-tone='fair'] {
        --tone: #f0b400;
      }
      strong {
        width: 38px;
        font-weight: 600;
      }
      progress {
        width: 80px;
        height: 6px;
        overflow: hidden;
        border: 0;
        border-radius: 99px;
        appearance: none;
        background: #e3e6ef;
      }
      progress::-webkit-progress-bar {
        background: #e3e6ef;
      }
      progress::-webkit-progress-value {
        border-radius: 99px;
        background: var(--tone);
      }
      progress::-moz-progress-bar {
        border-radius: 99px;
        background: var(--tone);
      }
    `,
  ],
})
export class ProgressCellRendererComponent implements ICellRendererAngularComp {
  value: number | null = null;
  tone: 'good' | 'fair' | 'low' = 'low';

  agInit(params: ProgressCellParams): void {
    this.setValue(params);
  }

  refresh(params: ProgressCellParams): boolean {
    this.setValue(params);
    return true;
  }

  private setValue({ value, goodFrom = 90, fairFrom = 80 }: ProgressCellParams): void {
    this.value = typeof value === 'number' ? value : null;
    const percent = this.value ?? 0;
    this.tone = percent >= goodFrom ? 'good' : percent >= fairFrom ? 'fair' : 'low';
  }
}
