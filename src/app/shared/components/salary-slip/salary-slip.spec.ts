import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Observable } from 'rxjs';
import { SalarySlip } from '@app/core/models/account.model';
import { SchoolSettingsService } from '@app/core/services/school-settings.service';
import { SalarySlipComponent } from './salary-slip';

describe('SalarySlipComponent', () => {
  it('asks for the logo once, even when the loading screen comes and goes', () => {
    const isLoading = signal(false);
    const sent = vi.fn();
    // Like the loading interceptor, it reads the signal while it is sent.
    const getLogo = () =>
      new Observable<Blob>(() => {
        sent(isLoading());
      });
    TestBed.configureTestingModule({
      imports: [SalarySlipComponent],
      providers: [{ provide: SchoolSettingsService, useValue: { getLogo } }],
    });
    TestBed.overrideComponent(SalarySlipComponent, { set: { template: '' } });
    const fixture = TestBed.createComponent(SalarySlipComponent);
    fixture.componentRef.setInput('slip', { school: { hasLogo: true } } as SalarySlip);
    fixture.detectChanges();
    isLoading.set(true);
    fixture.detectChanges();
    isLoading.set(false);
    fixture.detectChanges();
    expect(sent).toHaveBeenCalledOnce();
  });
});
