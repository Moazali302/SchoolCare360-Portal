import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { toHttpParams } from '@app/shared/utlis/paging.util';
import { API } from '../constants/api.constants';
import {
  PaySalariesPayload,
  Payroll,
  PayrollListItem,
  SalarySlip,
  UpdatePayslipPayload,
} from '../models/account.model';
import { ApiService } from './api.service';

const PATHS = API.PAYROLL;

/** The salaries of each month. Admin only, except for `getMine`. */
@Injectable({ providedIn: 'root' })
export class PayrollService {
  private readonly api = inject(ApiService);

  getAll(): Observable<PayrollListItem[]> {
    return this.api.get<PayrollListItem[]>(PATHS.LIST).pipe(map(({ data }) => data));
  }

  get(month: string): Observable<Payroll> {
    return this.api.get<Payroll>(PATHS.GET, toHttpParams({ month })).pipe(map(({ data }) => data));
  }

  generate(month: string): Observable<Payroll> {
    return this.change(PATHS.GENERATE, month);
  }

  recalculate(month: string): Observable<Payroll> {
    return this.change(PATHS.RECALCULATE, month);
  }

  approve(month: string): Observable<Payroll> {
    return this.change(PATHS.APPROVE, month);
  }

  reopen(month: string): Observable<Payroll> {
    return this.change(PATHS.REOPEN, month);
  }

  updatePayslip(id: number, payload: UpdatePayslipPayload): Observable<Payroll> {
    return this.api.put<Payroll>(PATHS.UPDATE_PAYSLIP(id), payload).pipe(map(({ data }) => data));
  }

  pay(payload: PaySalariesPayload): Observable<{ paid: number }> {
    return this.api.post<{ paid: number }>(PATHS.PAY, payload).pipe(map(({ data }) => data));
  }

  cancelPayment(paymentId: number): Observable<unknown> {
    return this.api.post<unknown>(PATHS.CANCEL_PAYMENT(paymentId));
  }

  getSlip(id: number): Observable<SalarySlip> {
    return this.api.get<SalarySlip>(PATHS.SLIP(id)).pipe(map(({ data }) => data));
  }

  emailSlip(id: number): Observable<unknown> {
    return this.api.post<unknown>(PATHS.EMAIL_SLIP(id));
  }

  /** The signed-in teacher's own paid salaries, newest first. */
  getMine(): Observable<SalarySlip[]> {
    return this.api.get<SalarySlip[]>(PATHS.MINE).pipe(map(({ data }) => data));
  }

  private change(path: string, month: string): Observable<Payroll> {
    return this.api.post<Payroll>(path, { month }).pipe(map(({ data }) => data));
  }
}
