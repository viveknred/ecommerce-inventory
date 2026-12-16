import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="row justify-content-center py-3">
      <div class="col-lg-6 col-md-8">
        <div class="surface-card auth-card">
          <div class="mb-4">
            <span class="eyebrow">GET STARTED</span>
            <h1 class="page-heading h2 mt-2 mb-2">Create your account</h1>
            <p class="muted mb-0">Join the marketplace as a customer or vendor.</p>
          </div>

          @if (errorMessage) {
            <div class="alert alert-danger py-2" role="alert">{{ errorMessage }}</div>
          }

          <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <div class="mb-3">
              <label class="form-label" for="register-name">Full name</label>
              <input id="register-name" class="form-control" formControlName="name" autocomplete="name" placeholder="Your full name">
              @if (form.controls.name.touched && form.controls.name.invalid) {
                <div class="error-text mt-1">Name is required.</div>
              }
            </div>

            <div class="mb-3">
              <label class="form-label" for="register-email">Email address</label>
              <input id="register-email" type="email" class="form-control" formControlName="email" autocomplete="email" placeholder="you@example.com">
              @if (form.controls.email.touched && form.controls.email.invalid) {
                <div class="error-text mt-1">Enter a valid email address.</div>
              }
            </div>

            <div class="mb-3">
              <label class="form-label" for="register-password">Password</label>
              <input id="register-password" type="password" class="form-control" formControlName="password" autocomplete="new-password" placeholder="At least 8 characters">
              @if (form.controls.password.touched && form.controls.password.invalid) {
                <div class="error-text mt-1">Password must contain at least 8 characters.</div>
              }
            </div>

            <div class="mb-3">
              <label class="form-label" for="register-role">Account type</label>
              <select id="register-role" class="form-select" formControlName="role">
                <option value="CUSTOMER">Customer</option>
                <option value="VENDOR">Vendor</option>
              </select>
            </div>

            @if (form.controls.role.value === 'VENDOR') {
              <div class="mb-3 vendor-fields">
                <label class="form-label" for="register-business">Business name</label>
                <input id="register-business" class="form-control" formControlName="businessName" placeholder="Your store or business name">
                <div class="form-text">Your registered email address will also be used as the vendor support email.</div>
                @if (form.controls.businessName.touched && form.controls.businessName.invalid) {
                  <div class="error-text mt-1">Business name is required for Vendor registration.</div>
                }
              </div>
            }

            <button class="btn btn-primary w-100 mt-2" type="submit" [disabled]="form.invalid || loading">
              {{ loading ? 'Creating account...' : 'Create account' }}
            </button>
          </form>

          <p class="text-center muted mt-4 mb-0">Already have an account? <a routerLink="/login" class="fw-semibold">Sign in</a></p>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .auth-card { padding: 34px; }
    .eyebrow { color: #3157d5; font-size: 11px; font-weight: 800; letter-spacing: .14em; }
    .vendor-fields { padding: 16px; border-radius: 12px; background: #f7f9ff; border: 1px solid #e3eaff; }
    @media (max-width: 575px) { .auth-card { padding: 24px; } }
  `]
})
export class RegisterComponent {
  private readonly formBuilder = inject(FormBuilder);
  readonly form = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(255)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    role: ['CUSTOMER' as 'CUSTOMER' | 'VENDOR', Validators.required],
    businessName: ['']
  });

  loading = false;
  errorMessage = '';

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
    private readonly toast: ToastService
  ) {
    this.form.controls.role.valueChanges.subscribe((role) => {
      const businessName = this.form.controls.businessName;
      if (role === 'VENDOR') {
        businessName.setValidators([Validators.required, Validators.maxLength(255)]);
      } else {
        businessName.clearValidators();
        businessName.setValue('');
      }
      businessName.updateValueAndValidity();
    });
  }

  submit(): void {
    this.errorMessage = '';
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const request = {
      name: value.name.trim(),
      email: value.email.trim(),
      password: value.password,
      role: value.role,
      ...(value.role === 'VENDOR' ? { businessName: value.businessName.trim() } : {})
    };

    this.loading = true;
    this.auth.register(request).subscribe({
      next: () => {
        this.loading = false;
        this.toast.show('Your account has been created. Please sign in.');
        void this.router.navigate(['/login'], { queryParams: { registered: 'true' } });
      },
      error: (error: unknown) => {
        this.loading = false;
        this.errorMessage = this.readError(error, 'Unable to create your account. Please try again.');
      }
    });
  }

  private readError(error: unknown, fallback: string): string {
    const response = error as { error?: { message?: string }; message?: string };
    return response.error?.message || response.message || fallback;
  }
}
