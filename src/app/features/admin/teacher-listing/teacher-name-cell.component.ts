import { Component } from '@angular/core';
import { ICellRendererAngularComp } from 'ag-grid-angular';
import { ICellRendererParams } from 'ag-grid-community';
import { TeacherListItem } from '@app/core/models/teacher.model';

const TONES = [
  { background: '#e4eafe', color: '#2a45b5' },
  { background: '#dcf5e6', color: '#146c40' },
  { background: '#fef0c3', color: '#7a5200' },
];

/** Initial, name and email of a teacher in one grid cell. */
@Component({
  selector: 'app-teacher-name-cell',
  standalone: true,
  template: `
    <span class="avatar" [style]="tone" aria-hidden="true">{{ initial }}</span>
    <span class="text">
      <strong [title]="teacher?.teacher_name ?? ''">{{ teacher?.teacher_name }}</strong>
      <small [title]="teacher?.email ?? ''">{{ teacher?.email }}</small>
    </span>
  `,
  styles: `
    :host {
      display: flex;
      height: 100%;
      align-items: center;
      gap: 14px;
    }
    .avatar {
      display: grid;
      width: 42px;
      height: 42px;
      flex: none;
      place-items: center;
      border-radius: 50%;
      font-weight: 700;
      line-height: 1;
    }
    .text {
      display: flex;
      min-width: 0;
      flex-direction: column;
      line-height: 1.3;
    }
    strong,
    small {
      overflow: hidden;
      text-overflow: ellipsis;
    }
    strong {
      font-size: 15px;
      font-weight: 700;
    }
    small {
      color: #5f6782;
      font-size: 13px;
    }
  `,
})
export class TeacherNameCellComponent implements ICellRendererAngularComp {
  teacher?: TeacherListItem;
  initial = '';
  /** Follows the id, so a teacher keeps the colour on every page. */
  tone = TONES[0];

  agInit(params: ICellRendererParams<TeacherListItem>): void {
    this.refresh(params);
  }

  refresh({ data }: ICellRendererParams<TeacherListItem>): boolean {
    this.teacher = data;
    this.initial = data?.teacher_name.trim().charAt(0).toUpperCase() ?? '';
    this.tone = TONES[(data?.id ?? 0) % TONES.length];
    return true;
  }
}
