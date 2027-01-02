import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { tap } from 'rxjs';
import { AccountSettings, Holiday } from '@app/core/models/account.model';
import { AccountSettingsService } from '@app/core/services/account-settings.service';
import { ToastService } from '@app/core/services/toast.service';
import { ConfirmDialogComponent } from '@app/shared/components/confirm-dialog/confirm-dialog';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { createAction } from '@app/shared/utlis/action.util';
import { loadable } from '@app/shared/utlis/loadable.util';
import { formatPkr } from '@app/shared/utlis/money.util';
import { addMonths, currentMonth } from '@app/shared/utlis/month.util';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const isWhole = (value: number | null, min: number, max: number): value is number =>
  value !== null && Number.isInteger(value) && value >= min && value <= max;

/** How salaries are worked out, the holidays, and where the ledger starts and is closed. */
@Component({
  selector: 'app-account-settings',
  imports: [DatePipe, FormsModule, ConfirmDialogComponent, LoadStateComponent],
  templateUrl: './account-settings.html',
  styleUrl: './account-settings.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountSettingsComponent {
  private readonly settingsService = inject(AccountSettingsService);
  private readonly toaster = inject(ToastService);

  readonly weekdays = WEEKDAYS;
  readonly settings = loadable(
    () => this.settingsService.get().pipe(tap((settings) => this.fill(settings))),
    'Unable to load the account settings.',
  );

  // ---------- Salary rules ----------

  readonly salaryDays = signal<number | null>(null);
  readonly latesPerDay = signal<number | null>(null);
  readonly casualDays = signal<number | null>(null);
  readonly sickDays = signal<number | null>(null);
  readonly otherDays = signal<number | null>(null);
  readonly weeklyOff = signal<number[]>([]);
  readonly usesCheckIns = signal(true);
  readonly savingRules = createAction();
  readonly rulesProblem = computed(() => {
    if (!isWhole(this.salaryDays(), 20, 31)) return 'The month can have 20 to 31 days.';
    if (!isWhole(this.latesPerDay(), 0, 31)) return 'Late arrivals can be 0 to 31.';
    const leave = [this.casualDays(), this.sickDays(), this.otherDays()];
    if (!leave.every((days) => isWhole(days, 0, 365))) return 'Leave can be 0 to 365 days.';
    if (this.weeklyOff().length > 6) return 'At least one day has to be a working day.';
    return '';
  });

  // ---------- Holidays ----------

  readonly year = signal(new Date().getFullYear());
  readonly holidays = loadable(
    () => this.settingsService.getHolidays(this.year()),
    'Unable to load the holidays.',
  );
  readonly title = signal('');
  readonly fromDate = signal('');
  readonly toDate = signal('');
  readonly holidayAction = createAction();
  readonly canAddHoliday = computed(
    () =>
      this.title().trim().length >= 2 &&
      !!this.fromDate() &&
      (!this.toDate() || this.toDate() >= this.fromDate()),
  );

  // ---------- Ledger ----------

  readonly openingAmount = signal<number | null>(0);
  readonly openingDate = signal('');
  readonly savingOpening = createAction();
  readonly lastFullMonth = addMonths(currentMonth(), -1);
  readonly closeMonth = signal(this.lastFullMonth);
  /** The month to close, or null to open all again; undefined without a question. */
  readonly closing = signal<string | null | undefined>(undefined);
  readonly closeAction = createAction();

  protected readonly formatPkr = formatPkr;

  toggleDay(day: number): void {
    this.weeklyOff.update((days) =>
      days.includes(day) ? days.filter((other) => other !== day) : [...days, day].sort(),
    );
  }

  saveRules(): void {
    if (this.rulesProblem()) return;
    this.savingRules.run(
      this.settingsService.updateRules({
        salaryDays: this.salaryDays() ?? 30,
        latesPerDay: this.latesPerDay() ?? 0,
        casualDays: this.casualDays() ?? 0,
        sickDays: this.sickDays() ?? 0,
        otherDays: this.otherDays() ?? 0,
        weeklyOff: this.weeklyOff(),
        usesCheckIns: this.usesCheckIns(),
      }),
      (settings) => {
        this.settings.set(settings);
        this.toaster.success('Salary rules saved. Calculate a draft payroll again to use them.');
      },
    );
  }

  addHoliday(): void {
    if (!this.canAddHoliday()) return;
    const fromDate = this.fromDate();
    this.holidayAction.run(
      this.settingsService.addHoliday({
        title: this.title().trim(),
        fromDate,
        toDate: this.toDate() || fromDate,
      }),
      () => {
        this.title.set('');
        this.fromDate.set('');
        this.toDate.set('');
        const year = Number(fromDate.slice(0, 4));
        if (year === this.year()) this.holidays.load();
        else this.year.set(year);
      },
    );
  }

  removeHoliday({ id }: Holiday): void {
    this.holidayAction.run(this.settingsService.removeHoliday(id), () => this.holidays.load());
  }

  saveOpening(): void {
    const amount = this.openingAmount();
    if (amount === null) return;
    this.savingOpening.run(
      this.settingsService.updateOpeningBalance({ amount, date: this.openingDate() || null }),
      (settings) => {
        this.settings.set(settings);
        this.toaster.success('Opening balance saved.');
      },
    );
  }

  close(month: string | null): void {
    this.closeAction.run(this.settingsService.closeThrough(month), (settings) => {
      this.settings.set(settings);
      this.closing.set(undefined);
    });
  }

  private fill({ rules, openingBalance }: AccountSettings): void {
    this.salaryDays.set(rules.salaryDays);
    this.latesPerDay.set(rules.latesPerDay);
    this.casualDays.set(rules.casualDays);
    this.sickDays.set(rules.sickDays);
    this.otherDays.set(rules.otherDays);
    this.weeklyOff.set(rules.weeklyOff);
    this.usesCheckIns.set(rules.usesCheckIns);
    this.openingAmount.set(openingBalance.amount);
    this.openingDate.set(openingBalance.date ?? '');
  }
}
