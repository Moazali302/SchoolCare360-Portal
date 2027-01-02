import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ICellRendererParams } from 'ag-grid-community';
import { GridIconsComponent } from './grid-icons';

describe('GridIconsComponent', () => {
  let component: GridIconsComponent;
  let fixture: ComponentFixture<GridIconsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GridIconsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GridIconsComponent);
    component = fixture.componentInstance;
    component.agInit({ node: { data: {} } } as ICellRendererParams);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
