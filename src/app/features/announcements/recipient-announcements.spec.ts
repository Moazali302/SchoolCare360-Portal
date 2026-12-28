import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { ReceivedAnnouncement } from '@app/core/models/school-announcement.model';
import { SchoolAnnouncementsService } from '@app/core/services/school-announcements.service';
import { RecipientAnnouncementsComponent } from './recipient-announcements';

const ANNOUNCEMENT: ReceivedAnnouncement = {
  id: 'a',
  title: 'Staff meeting',
  message: 'At 2 PM',
  priority: 'URGENT',
  audienceLabel: 'Teachers',
  createdByName: 'Sana Admin',
  publishedAt: '2026-12-10T10:30:00.000Z',
};

describe('RecipientAnnouncementsComponent', () => {
  const page = (items: ReceivedAnnouncement[]) =>
    of({ data: { items, total: items.length, page: 1, limit: 20, totalPages: 1 } });
  const getReceived = vi.fn(() => page([ANNOUNCEMENT]));
  const getSentToClasses = vi.fn(() => page([]));

  const setup = (viewer: string) => {
    getReceived.mockClear();
    getSentToClasses.mockClear();
    TestBed.configureTestingModule({
      imports: [RecipientAnnouncementsComponent],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { data: { viewer } } } },
        { provide: SchoolAnnouncementsService, useValue: { getReceived, getSentToClasses } },
      ],
    });
    const fixture = TestBed.createComponent(RecipientAnnouncementsComponent);
    fixture.detectChanges();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  };

  it('shows a student what they received, with nothing to send', () => {
    const { element } = setup('student');

    expect(getReceived).toHaveBeenCalledWith(1, 20);
    expect(element.querySelector('article')?.textContent).toContain('Staff meeting');
    expect(element.querySelector('article')?.textContent).toContain('By Sana Admin');
    expect(element.querySelectorAll('button')).toHaveLength(0);
  });

  it('gives a teacher the sent list and opens it after sending', () => {
    const { fixture, element } = setup('teacher');
    expect(element.textContent).toContain('+ New Announcement');

    fixture.componentInstance.onSent();
    fixture.detectChanges();

    expect(getSentToClasses).toHaveBeenCalledWith(1, 20);
    expect(element.textContent).toContain('You have not sent any announcement yet.');
  });
});
