import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RowLinkDirective } from './row-link.directive';

@Component({
  imports: [RowLinkDirective],
  template: `
    <table>
      <tbody>
        <tr [appRowLink]="['/admin/students', 7]">
          <td>Hamza</td>
          <td><button type="button"><span>⋮</span></button></td>
        </tr>
      </tbody>
    </table>
  `,
})
class HostComponent {}

describe('RowLinkDirective', () => {
  it('opens the page from the row but not from its buttons', () => {
    TestBed.configureTestingModule({ imports: [HostComponent], providers: [provideRouter([])] });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('button span').click();
    expect(navigate).not.toHaveBeenCalled();
    fixture.nativeElement.querySelector('td').click();
    expect(navigate).toHaveBeenCalledExactlyOnceWith(['/admin/students', 7]);
  });
});
