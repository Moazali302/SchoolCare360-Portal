import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { StudentVoucher } from '@app/core/models/student-portal.model';
import { StudentPortalService } from '@app/core/services/student-portal.service';
import { StudentVoucherComponent } from './student-voucher';

const VOUCHER: StudentVoucher = {
  schoolName: 'Allied School',
  account: { bankName: 'Meezan Bank', accountTitle: 'Allied', accountNumber: 'PK36' },
  studentName: 'Ali Raza',
  rollNo: '0812',
  className: '8-A',
  bill: {
    id: 'fee-1',
    month: '2026-10',
    voucherNo: 'TH-2610-0812',
    total: 8500,
    paid: 0,
    status: 'Pending',
    dueDate: '2026-10-10',
    isPastDue: false,
    monthlyFee: 8500,
    carried: [],
    charges: [],
    payments: [],
  },
};

describe('StudentVoucherComponent', () => {
  const params = new BehaviorSubject(convertToParamMap({}));
  const portal = { getVoucher: vi.fn() };
  const print = vi.fn();
  let fixture: ComponentFixture<StudentVoucherComponent>;

  const open = async (query: Record<string, string>) => {
    params.next(convertToParamMap(query));
    fixture = TestBed.createComponent(StudentVoucherComponent);
    await fixture.whenStable();
  };
  const copies = () =>
    [...(fixture.nativeElement as HTMLElement).querySelectorAll('.copy h2')].map((title) =>
      title.textContent?.trim(),
    );

  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal('print', print);
    portal.getVoucher.mockReturnValue(of(VOUCHER));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: StudentPortalService, useValue: portal },
        { provide: ActivatedRoute, useValue: { queryParamMap: params } },
      ],
    });
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('shows the chosen bill with a bank copy', async () => {
    await open({ bill: 'fee-1' });
    expect(portal.getVoucher).toHaveBeenCalledWith('fee-1');
    expect(copies()).toEqual(['Bank copy', 'School copy', 'Student copy']);
    expect(print).not.toHaveBeenCalled();

    params.next(convertToParamMap({}));
    await fixture.whenStable();
    expect(portal.getVoucher).toHaveBeenLastCalledWith(undefined);
  });

  it('sends the student to the school office without a bank account', async () => {
    portal.getVoucher.mockReturnValue(of({ ...VOUCHER, account: null }));
    await open({});
    expect(copies()).toEqual(['School copy', 'Student copy']);
    expect(fixture.nativeElement.textContent).toContain('Pay at the school office');
  });

  it('prints by itself when asked to, and takes that out of the address', async () => {
    await open({ print: '1' });
    expect(print).toHaveBeenCalledTimes(1);
    expect(document.title).toBe('Fee voucher TH-2610-0812');
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(
      [],
      expect.objectContaining({ queryParams: { print: null }, replaceUrl: true }),
    );
    window.dispatchEvent(new Event('afterprint'));
    expect(document.title).not.toBe('Fee voucher TH-2610-0812');
  });
});
