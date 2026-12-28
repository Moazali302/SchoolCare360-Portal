import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export interface ChatMessage {
  message: string;
  author: string;
  createdAt: string;
  /** Written by the person who looks at it; shown on the right. */
  isOwn: boolean;
}

/** A conversation, oldest message first. */
@Component({
  selector: 'app-message-list',
  imports: [DatePipe],
  template: `
    <ol>
      @for (item of messages(); track $index) {
        <li [class.is-own]="item.isOwn">
          <small>{{ item.author }} · {{ item.createdAt | date: 'MMM d, HH:mm' }}</small>
          <p>{{ item.message }}</p>
        </li>
      }
    </ol>
  `,
  styleUrl: './message-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MessageListComponent {
  readonly messages = input.required<ChatMessage[]>();
}
