import { TestBed } from '@angular/core/testing';
import { ICellRendererParams } from 'ag-grid-community';
import { of } from 'rxjs';
import { WebsiteReview } from '@app/core/models/website-review.model';
import { SuperAdminService } from '@app/core/services/super-admin.service';
import { ToastService } from '@app/core/services/toast.service';
import { ReviewsComponent } from './reviews';

describe('ReviewsComponent', () => {
  const review: WebsiteReview = {
    id: 7,
    full_name: 'Ahmed Khan',
    school_name: 'Green Valley School, principal',
    email: 'ahmed@example.com',
    phone: '+923001234567',
    rating: 4,
    message: 'Fees are easier now.',
    status: 'new',
    created_at: '2026-12-10T11:00:00.000Z',
  };
  const updateWebsiteReviewStatus = vi.fn((_id: number, status: string) =>
    of({ data: { ...review, status } }),
  );
  const deleteWebsiteReview = vi.fn(() => of({ data: { id: 7 } }));

  const render = () => {
    TestBed.configureTestingModule({
      imports: [ReviewsComponent],
      providers: [
        {
          provide: SuperAdminService,
          useValue: {
            getWebsiteReviews: () => of({ data: [review] }),
            updateWebsiteReviewStatus,
            deleteWebsiteReview,
          },
        },
        { provide: ToastService, useValue: { success: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(ReviewsComponent);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    return {
      fixture,
      page,
      element: fixture.nativeElement as HTMLElement,
      counts: () => page.statCards().map((card) => card.value),
      actions: (data: WebsiteReview) => {
        const { cellRendererParams } = page.columnDefs.find(({ colId }) => colId === 'actions')!;
        return cellRendererParams({ data } as ICellRendererParams<WebsiteReview>);
      },
    };
  };

  beforeEach(() => vi.clearAllMocks());

  it('shows a review in full and approves it', () => {
    const { fixture, page, element, counts, actions } = render();
    expect(counts()).toEqual([1, 0, 0]);

    actions(review).onView({ rowData: review });
    fixture.detectChanges();
    const dialog = element.querySelector('[role="dialog"]')!;
    expect(dialog.textContent).toContain('Fees are easier now.');
    expect(dialog.textContent).toContain('4 out of 5');

    dialog.querySelector<HTMLButtonElement>('.lead__action--main')!.click();
    fixture.detectChanges();
    expect(updateWebsiteReviewStatus).toHaveBeenCalledWith(7, 'approved');
    expect(counts()).toEqual([0, 1, 0]);
    expect(page.selected()).toBeNull();
  });

  it('offers approval in the row menu until the review is approved', () => {
    const { actions, counts } = render();
    expect(actions({ ...review, status: 'approved' }).onApprove).toBeUndefined();

    actions(review).onApprove({ rowData: review });
    expect(counts()).toEqual([0, 1, 0]);
  });

  it('deletes a review only after it is confirmed', () => {
    const { fixture, element, page, actions } = render();
    actions(review).onDelete({ rowData: review });
    fixture.detectChanges();
    expect(deleteWebsiteReview).not.toHaveBeenCalled();

    element.querySelector<HTMLButtonElement>('.confirm-dialog__confirm')!.click();
    fixture.detectChanges();
    expect(deleteWebsiteReview).toHaveBeenCalledWith(7);
    expect(page.reviews()).toEqual([]);
    expect(element.querySelector('app-confirm-dialog')).toBeNull();
  });
});
