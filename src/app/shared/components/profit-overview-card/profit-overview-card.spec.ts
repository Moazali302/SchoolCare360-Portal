import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProfitOverviewCardComponent } from './profit-overview-card';

describe('ProfitOverviewCardComponent', () => {
  let component: ProfitOverviewCardComponent;
  let fixture: ComponentFixture<ProfitOverviewCardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProfitOverviewCardComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ProfitOverviewCardComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('data', { segments: [] });
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
