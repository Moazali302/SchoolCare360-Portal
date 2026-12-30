import { HTTP_INTERCEPTORS, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { LoadingInterceptor } from '@app/core/interceptors/loading.interceptor';
import { BoardClass, BoardStudent } from '@app/core/models/board-registration.model';
import { AdminStudentsService } from '@app/core/services/admin-students.service';
import { BoardRegistrationService } from '@app/core/services/board-registration.service';
import { LoaderService } from '@app/core/services/loader.service';
import { ToastService } from '@app/core/services/toast.service';
import { BoardRegistrationComponent } from './board-registration';

const student = (id: string) =>
  ({ id, name: `Student ${id}`, hasPhoto: true, missing: [] }) as unknown as BoardStudent;

describe('BoardRegistrationComponent', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      imports: [BoardRegistrationComponent],
      providers: [
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        { provide: HTTP_INTERCEPTORS, useClass: LoadingInterceptor, multi: true },
        { provide: AdminStudentsService, useValue: { getClassOptions: () => of([]) } },
        { provide: ToastService, useValue: {} },
      ],
    });
    vi.spyOn(TestBed.inject(BoardRegistrationService), 'getClass').mockReturnValue(
      of({ className: '9-A', students: [student('a'), student('b')] } as unknown as BoardClass),
    );
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:photo');
    vi.spyOn(URL, 'revokeObjectURL').mockReturnValue(undefined);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('asks for a photo once, also when the loading screen shows up and goes away', () => {
    const fixture = TestBed.createComponent(BoardRegistrationComponent);
    const http = TestBed.inject(HttpTestingController);
    const { isLoading } = TestBed.inject(LoaderService);
    const component = fixture.componentInstance;
    component.classId.set('class-1');
    fixture.detectChanges();

    component.selectedId.set('a');
    fixture.detectChanges();
    const request = http.expectOne(({ url }) => url.endsWith('/a'));
    vi.advanceTimersByTime(200);
    expect(isLoading()).toBe(true);
    fixture.detectChanges();
    expect(request.cancelled).toBe(false);

    request.flush(new Blob(['photo']));
    vi.advanceTimersByTime(1000);
    expect(isLoading()).toBe(false);
    fixture.detectChanges();
    http.verify();
    expect(component.photoUrl()).toBe('blob:photo');

    component.selectedId.set('b');
    fixture.detectChanges();
    http.expectOne(({ url }) => url.endsWith('/b'));
  });
});
