import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PasswordFieldComponent } from './password-field';

@Component({
  imports: [PasswordFieldComponent],
  template: `<app-password-field><input type="password" value="secret123" /></app-password-field>`,
})
class HostComponent {}

describe('PasswordFieldComponent', () => {
  it('shows and hides the typed password', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    const eye: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    const click = () => {
      eye.click();
      fixture.detectChanges();
    };

    expect([input.type, eye.ariaLabel ?? eye.getAttribute('aria-label')]).toEqual(['password', 'Show password']);
    click();
    expect([input.type, input.value, eye.getAttribute('aria-label')]).toEqual(['text', 'secret123', 'Hide password']);
    click();
    expect([input.type, eye.getAttribute('aria-label')]).toEqual(['password', 'Show password']);
  });
});
