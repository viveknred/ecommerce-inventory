import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EMPTY, catchError, finalize } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="row justify-content-center align-items-center auth-layout">
      <div class="col-lg-5 col-md-7">
        <div class="surface-card auth-card">
          <div class="mb-4">
            <span class="eyebrow">WELCOME BACK</span>
            <h1 class="page-heading h2 mt-2 mb-2">Sign in to your account</h1>
            <p class="muted mb-0">Access your catalogue, orders and account dashboard.</p>
          </div>

          @if (notice) {
            <div class="alert alert-info py-2" role="status">{{ notice }}</div>
          }
          @if (errorMessage) {
            <div class="alert alert-danger py-2" role="alert">{{ errorMessage }}</div>
          }

          <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <div class="mb-3">
              <label class="form-label" for="login-email">Email address</label>
              <input id="login-email" type="email" class="form-control" formControlName="email" autocomplete="email" placeholder="you@example.com">
              @if (form.controls.email.touched && form.controls.email.invalid) {
                <div class="error-text mt-1">Enter a valid email address.</div>
              }
            </div>

            <div class="mb-3">
              <label class="form-label" for="login-password">Password</label>
              <input id="login-password" type="password" class="form-control" formControlName="password" autocomplete="current-password" placeholder="Enter your password">
              @if (form.controls.password.touched && form.controls.password.invalid) {
                <div class="error-text mt-1">Password is required.</div>
              }
            </div>

            <button class="btn btn-primary w-100 mt-2" type="submit" [disabled]="form.invalid || loading">
              {{ loading ? 'Signing in...' : 'Sign in' }}
            </button>
          </form>

          <p class="text-center muted mt-4 mb-0">New here? <a routerLink="/register" class="fw-semibold">Create an account</a></p>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .auth-layout { min-height: 620px; }
    .auth-card { padding: 34px; }
    .eyebrow { color: #3157d5; font-size: 11px; font-weight: 800; letter-spacing: .14em; }
    @media (max-width: 575px) { .auth-card { padding: 24px; } }
  `]
})
export class LoginComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly changeDetector = inject(ChangeDetectorRef);

  readonly form = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });

  loading = false;
  errorMessage = '';
  notice = '';
  private returnUrl = '';

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
    private readonly route: ActivatedRoute,
    private readonly toast: ToastService
  ) {}

  ngOnInit(): void {
    const query = this.route.snapshot.queryParamMap;
    if (query.get('registered') === 'true') {
      this.notice = 'Registration successful. Sign in with your new account.';
    } else if (query.get('sessionExpired') === 'true') {
      this.notice = 'Your session expired. Please sign in again.';
    }

    const requestedReturnUrl = query.get('returnUrl');
    if (requestedReturnUrl?.startsWith('/') && !requestedReturnUrl.startsWith('//')) {
      this.returnUrl = requestedReturnUrl;
    }
  }

  submit(): void {
    this.errorMessage = '';

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.changeDetector.detectChanges();
      return;
    }

    this.loading = true;
    this.changeDetector.detectChanges();

    this.auth.login(this.form.getRawValue()).pipe(
      catchError((error: unknown) => {
        this.errorMessage = this.readError(error, 'Invalid email or password.');
        this.loading = false;
        this.changeDetector.detectChanges();
        return EMPTY;
      }),
      finalize(() => {
        this.loading = false;
        this.changeDetector.detectChanges();
      })
    ).subscribe({
      next: () => {
        this.loading = false;
        this.changeDetector.detectChanges();
        this.toast.show('Signed in successfully.');
        void this.router.navigateByUrl(
          this.returnUrl || (this.auth.hasRole('VENDOR') ? '/vendor/dashboard' : '/products')
        );
      }
    });
  }

  private readError(error: unknown, fallback: string): string {
    const response = error as { error?: { message?: string }; message?: string };
    return response.error?.message || response.message || fallback;
  }
}
