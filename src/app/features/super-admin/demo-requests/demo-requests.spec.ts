import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { SuperAdminService } from '@app/core/services/super-admin.service';
import { ToastService } from '@app/core/services/toast.service';
import { DemoRequestsComponent } from './demo-requests';

describe('DemoRequestsComponent', () => {
  const demoRequest = {
    id: '42',
    full_name: 'Ahmed Khan',
    email: 'ahmed@example.com',
    phone: '+923001234567',
    school_name: 'Green Valley School',
    message: 'Interested in a demo',
    status: 'new' as const,
    created_at: '2026-12-10T11:00:00.000Z',
  };
  const getDemoRequests = vi.fn(() => of([demoRequest]));

  beforeEach(() => {
    getDemoRequests.mockClear();
    TestBed.configureTestingModule({
      imports: [DemoRequestsComponent],
      providers: [
        provideRouter([]),
        {
          provide: SuperAdminService,
          useValue: { getDemoRequests, updateDemoRequestStatus: vi.fn() },
        },
        { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
      ],
    });
  });

  it('loads every demo request and opens one with its message', () => {
    const fixture = TestBed.createComponent(DemoRequestsComponent);
    fixture.detectChanges();

    expect(getDemoRequests).toHaveBeenCalledOnce();
    expect(fixture.componentInstance.requests).toEqual([demoRequest]);
    expect(fixture.nativeElement.querySelector('app-stat-card').textContent).toContain('1');

    fixture.componentInstance.onView(demoRequest);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="dialog"]').textContent).toContain(
      'Interested in a demo',
    );
  });
});
