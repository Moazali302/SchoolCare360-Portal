import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { SchoolAnnouncementsService } from '@app/core/services/school-announcements.service';
import { ToastService } from '@app/core/services/toast.service';
import { ClassAnnouncementFormComponent } from './class-announcement-form';

const CLASSES = [
  { id: 'c8', label: '8-A' },
  { id: 'c9', label: '9-B' },
];

describe('ClassAnnouncementFormComponent', () => {
  const createForClass = vi.fn();
  const success = vi.fn();

  const setup = (classes: typeof CLASSES) => {
    createForClass.mockReset().mockReturnValue(of({ data: { id: 'a', classLabel: '8-A' } }));
    success.mockReset();
    TestBed.configureTestingModule({
      imports: [ClassAnnouncementFormComponent],
      providers: [
        {
          provide: SchoolAnnouncementsService,
          useValue: { getMyClasses: () => of({ data: classes }), createForClass },
        },
        { provide: ToastService, useValue: { success, error: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(ClassAnnouncementFormComponent);
    fixture.detectChanges();
    return fixture;
  };

  it('sends to the chosen class', () => {
    const { componentInstance: component } = setup(CLASSES);
    const sent = vi.fn();
    component.sent.subscribe(sent);
    const value = {
      classId: 'c8',
      title: 'Test',
      message: 'Chapter 3',
      priority: 'URGENT' as const,
    };

    component.form.setValue(value);
    component.send();

    expect(createForClass).toHaveBeenCalledWith(value);
    expect(success).toHaveBeenCalledWith('Announcement sent to class 8-A.');
    expect(sent).toHaveBeenCalled();
  });

  it('asks for a class and real text first', () => {
    const { componentInstance: component } = setup(CLASSES);

    component.form.patchValue({ title: '  ', message: 'Chapter 3' });
    component.send();

    expect(component.form.controls.classId.invalid).toBe(true);
    expect(component.form.controls.title.invalid).toBe(true);
    expect(createForClass).not.toHaveBeenCalled();
  });

  it('chooses the only class, and explains when there is none', () => {
    expect(setup([CLASSES[0]]).componentInstance.form.value.classId).toBe('c8');

    TestBed.resetTestingModule();
    const element = setup([]).nativeElement as HTMLElement;
    expect(element.querySelector('form')).toBeNull();
    expect(element.textContent).toContain('no class on the timetable');
  });
});
