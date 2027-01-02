import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AnalyticsSeries } from '@app/core/models/analytics.model';
import { AnalyticsCardComponent } from './analytics-card';

describe('AnalyticsCardComponent', () => {
  let component: AnalyticsCardComponent;
  let fixture: ComponentFixture<AnalyticsCardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AnalyticsCardComponent],
      providers: [provideRouter([])],
    })
    .compileComponents();

    fixture = TestBed.createComponent(AnalyticsCardComponent);
    component = fixture.componentInstance;
    const series = { points: [] } as unknown as AnalyticsSeries;
    fixture.componentRef.setInput('title', 'Analytics');
    fixture.componentRef.setInput('dataByRange', { '7D': series, '30D': series, '90D': series });
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
