import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ContactMessage } from '@app/core/models/contact-message.model';
import { SuperAdminService } from '@app/core/services/super-admin.service';
import { ToastService } from '@app/core/services/toast.service';
import { ContactMessagesComponent } from './contact-messages';

describe('ContactMessagesComponent', () => {
  const message: ContactMessage = {
    id: 7,
    full_name: 'Ahmed Khan',
    school_name: null,
    email: 'ahmed@example.com',
    phone: '+923001234567',
    message: 'Do you support two campuses?',
    status: 'new',
    created_at: '2026-12-10T11:00:00.000Z',
  };
  const updateContactMessageStatus = vi.fn(() => of({ data: { ...message, status: 'replied' } }));

  it('opens a message and updates its status', () => {
    TestBed.configureTestingModule({
      imports: [ContactMessagesComponent],
      providers: [
        {
          provide: SuperAdminService,
          useValue: {
            getContactMessages: () => of({ data: [message] }),
            updateContactMessageStatus,
          },
        },
        { provide: ToastService, useValue: { success: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(ContactMessagesComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance.statCards().map((card) => card.value)).toEqual([1, 0, 0]);

    fixture.componentInstance.selected.set(message);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    const dialog = element.querySelector('[role="dialog"]')!;
    expect(dialog.textContent).toContain('Do you support two campuses?');

    const buttons = [...dialog.querySelectorAll<HTMLButtonElement>('footer button')];
    expect(buttons.map((button) => button.textContent?.trim())).toEqual([
      'Mark as replied',
      'Mark as closed',
    ]);
    buttons[0].click();
    fixture.detectChanges();

    expect(updateContactMessageStatus).toHaveBeenCalledWith(7, 'replied');
    expect(fixture.componentInstance.statCards().map((card) => card.value)).toEqual([0, 1, 0]);
    expect(element.querySelector('[role="dialog"]')).toBeNull();
  });
});
