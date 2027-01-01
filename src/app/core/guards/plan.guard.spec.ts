import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { API } from '../constants/api.constants';
import { planRoutes } from '../routing/plan.routes';
import { CurrentPlanService } from '../services/current-plan.service';

@Component({ template: '' })
class PageComponent {}

describe('PlanGuard', () => {
  let http: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          {
            path: 'admin',
            children: [
              planRoutes('analytics', [{ path: 'analytics', component: PageComponent }]),
              { path: 'plan/:feature', component: PageComponent },
            ],
          },
        ]),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });
  afterEach(() => http.verify());

  const plan = (isOpen: boolean) => ({ features: [{ key: 'analytics', isOpen }] });
  const nextRequest = () =>
    vi.waitFor(() => http.expectOne((request) => request.url.endsWith(API.PLAN)));

  it('opens a page of the plan', async () => {
    const navigation = router.navigateByUrl('/admin/analytics');
    (await nextRequest()).flush({ data: plan(true) });
    await navigation;
    expect(router.url).toBe('/admin/analytics');
  });

  it('leads to the page about upgrading when the plan still has no such feature', async () => {
    TestBed.inject(CurrentPlanService).plan.set(plan(false) as never);
    const navigation = router.navigateByUrl('/admin/analytics');
    (await nextRequest()).flush({ data: plan(false) });
    await navigation;
    expect(router.url).toBe('/admin/plan/analytics');
  });

  it('opens it right after an upgrade, without a new login', async () => {
    TestBed.inject(CurrentPlanService).plan.set(plan(false) as never);
    const navigation = router.navigateByUrl('/admin/analytics');
    (await nextRequest()).flush({ data: plan(true) });
    await navigation;
    expect(router.url).toBe('/admin/analytics');
  });

  it('keeps nobody out when the plan cannot be loaded', async () => {
    const navigation = router.navigateByUrl('/admin/analytics');
    (await nextRequest()).flush(null, { status: 500, statusText: 'Error' });
    await navigation;
    expect(router.url).toBe('/admin/analytics');
  });
});
