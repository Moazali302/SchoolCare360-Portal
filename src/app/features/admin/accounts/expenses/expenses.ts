import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable, catchError, map, of, switchMap } from 'rxjs';
import {
  BILL_MAX_BYTES,
  BILL_TYPES,
  Expense,
  PaymentMethod,
  RecurringExpense,
} from '@app/core/models/account.model';
import { FEE_PAYMENT_METHOD_LABELS } from '@app/core/models/fee.model';
import { ExpensesService } from '@app/core/services/expenses.service';
import { ToastService } from '@app/core/services/toast.service';
import { BadgeComponent } from '@app/shared/components/badge/badge';
import { ConfirmDialogComponent } from '@app/shared/components/confirm-dialog/confirm-dialog';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { PaginationComponent } from '@app/shared/components/pagination/pagination';
import { createAction } from '@app/shared/utlis/action.util';
import { toDateKey } from '@app/shared/utlis/date.util';
import { debounced } from '@app/shared/utlis/debounced.util';
import { downloadBlob } from '@app/shared/utlis/file-download.util';
import { loadable } from '@app/shared/utlis/loadable.util';
import { formatPkr, isMoneyAmount } from '@app/shared/utlis/money.util';
import { currentMonth, isMonthValue } from '@app/shared/utlis/month.util';

const PAGE_SIZE = 20;

/** What the school spends apart from salaries: once, or every month. */
@Component({
  selector: 'app-expenses',
  imports: [
    DatePipe,
    FormsModule,
    BadgeComponent,
    ConfirmDialogComponent,
    LoadStateComponent,
    PaginationComponent,
  ],
  templateUrl: './expenses.html',
  styleUrl: './expenses.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExpensesComponent {
  private readonly expensesService = inject(ExpensesService);
  private readonly toaster = inject(ToastService);

  readonly today = toDateKey(new Date());
  readonly thisMonth = currentMonth();
  readonly methodLabels = FEE_PAYMENT_METHOD_LABELS;
  readonly methods = Object.entries(FEE_PAYMENT_METHOD_LABELS);
  readonly billTypes = BILL_TYPES;

  readonly month = signal(this.thisMonth);
  readonly categoryFilter = signal('');
  readonly searchText = signal('');
  private readonly search = debounced(this.searchText);
  readonly page = linkedSignal({
    source: () => [this.month(), this.categoryFilter(), this.search()],
    computation: () => 1,
  });
  readonly expenses = loadable(
    () =>
      this.expensesService.getAll({
        month: this.month(),
        category: this.categoryFilter(),
        search: this.search(),
        page: this.page(),
        limit: PAGE_SIZE,
      }),
    'Unable to load the expenses.',
  );
  readonly categories = loadable(
    () => this.expensesService.getCategories(),
    'Unable to load the categories.',
  );
  readonly recurring = loadable(
    () => this.expensesService.getRecurring(),
    'Unable to load the monthly expenses.',
  );

  // ---------- The form: one expense, or one that comes every month ----------

  readonly isMonthly = signal(false);
  /** The monthly expense being changed. */
  readonly editing = signal<RecurringExpense | null>(null);
  /** The monthly expense that is being paid now. */
  readonly paying = signal<RecurringExpense | null>(null);
  readonly category = signal('');
  readonly title = signal('');
  readonly paidTo = signal('');
  readonly amount = signal<number | null>(null);
  readonly spentOn = signal(this.today);
  readonly method = signal<PaymentMethod>('cash');
  readonly reference = signal('');
  readonly dayOfMonth = signal<number | null>(1);
  readonly bill = signal<File | null>(null);
  readonly saving = createAction();
  readonly problem = computed(() => {
    if (this.category().trim().length < 2) return 'Choose or type a category.';
    if (this.title().trim().length < 2) return 'Enter what it is for.';
    if (!isMoneyAmount(this.amount())) return 'Enter the amount.';
    if (this.isMonthly()) {
      const day = this.dayOfMonth();
      return day !== null && Number.isInteger(day) && day >= 1 && day <= 31
        ? ''
        : 'Choose a day from 1 to 31.';
    }
    if (!this.spentOn() || this.spentOn() > this.today) return 'Choose the day, up to today.';
    if ((this.bill()?.size ?? 0) > BILL_MAX_BYTES) return 'The bill can be 5 MB at most.';
    return '';
  });

  readonly action = createAction();
  readonly cancelling = signal<Expense | null>(null);
  readonly deleting = signal<RecurringExpense | null>(null);

  protected readonly formatPkr = formatPkr;

  showMonth(month: string): void {
    if (isMonthValue(month)) this.month.set(month);
  }

  /** Empties the form, or fills it with a monthly expense to change. */
  startMonthly(editing: RecurringExpense | null = null): void {
    this.fill(editing);
    this.editing.set(editing);
    this.isMonthly.set(true);
  }

  startSingle(paying: RecurringExpense | null = null): void {
    this.fill(paying);
    this.paying.set(paying);
    this.isMonthly.set(false);
  }

  save(): void {
    const amount = this.amount();
    const dayOfMonth = this.dayOfMonth();
    if (this.problem() || amount === null) return;
    const details = {
      category: this.category().trim(),
      title: this.title().trim(),
      paidTo: this.paidTo().trim() || undefined,
      amount,
    };
    if (this.isMonthly()) {
      this.saving.run(
        this.expensesService.saveRecurring(this.editing()?.id ?? null, {
          ...details,
          dayOfMonth: dayOfMonth ?? 1,
        }),
        (recurring) => {
          this.recurring.set(recurring);
          this.toaster.success('Monthly expense saved.');
          this.startMonthly();
          this.categories.load();
        },
      );
      return;
    }
    this.saving.run(
      this.expensesService
        .create({
          ...details,
          spentOn: this.spentOn(),
          method: this.method(),
          reference: this.reference().trim() || undefined,
          recurringId: this.paying()?.id,
        })
        .pipe(switchMap((expense) => this.addBill(expense))),
      (isComplete) => {
        // Otherwise the error of the upload is on the screen.
        if (isComplete) this.toaster.success('Expense recorded.');
        this.startSingle();
        this.reload();
      },
    );
  }

  cancel({ id }: Expense): void {
    this.action.run(this.expensesService.cancel(id), () => {
      this.cancelling.set(null);
      this.reload();
    });
  }

  remove({ id }: RecurringExpense): void {
    this.action.run(this.expensesService.removeRecurring(id), (recurring) => {
      this.recurring.set(recurring);
      this.deleting.set(null);
      if (this.editing()?.id === id) this.startMonthly();
      if (this.paying()?.id === id) this.startSingle();
    });
  }

  attachBill({ id }: Expense, file: File | undefined): void {
    if (!file) return;
    if (file.size > BILL_MAX_BYTES) {
      this.toaster.error('The bill can be 5 MB at most.');
      return;
    }
    this.action.run(this.expensesService.uploadBill(id, file), () => {
      this.toaster.success('Bill saved.');
      this.expenses.load();
    });
  }

  downloadBill({ id, title }: Expense): void {
    this.action.run(this.expensesService.getBill(id), (file) => {
      const ending = { 'application/pdf': 'pdf', 'image/png': 'png' }[file.type] ?? 'jpg';
      downloadBlob(file, `bill-${id}-${title}.${ending}`);
    });
  }

  /** The expense is recorded already, so a failed upload does not undo it. */
  private addBill({ id }: Expense): Observable<boolean> {
    const bill = this.bill();
    return bill
      ? this.expensesService.uploadBill(id, bill).pipe(
          map(() => true),
          catchError(() => of(false)),
        )
      : of(true);
  }

  private fill(from: RecurringExpense | null): void {
    this.editing.set(null);
    this.paying.set(null);
    this.category.set(from?.category ?? '');
    this.title.set(from?.title ?? '');
    this.paidTo.set(from?.paidTo ?? '');
    this.amount.set(from?.amount ?? null);
    this.dayOfMonth.set(from?.dayOfMonth ?? 1);
    this.spentOn.set(this.today);
    this.method.set('cash');
    this.reference.set('');
    this.bill.set(null);
  }

  private reload(): void {
    this.expenses.load();
    this.recurring.load();
    this.categories.load();
  }
}
