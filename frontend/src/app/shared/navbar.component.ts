import { Component } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { ToastService } from '../core/services/toast.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [AsyncPipe, RouterLink, RouterLinkActive],
  template: `
    <nav class="navbar navbar-expand-lg bg-white border-bottom sticky-top">
      <div class="container py-1">
        <a class="navbar-brand d-flex align-items-center gap-2 fw-bold" routerLink="/products">
          <span class="brand-mark">E</span>
          <span>Ecommerce<span class="brand-light">Inventory</span></span>
        </a>

        <button class="navbar-toggler" type="button" aria-label="Toggle navigation" (click)="menuOpen = !menuOpen">
          <span class="navbar-toggler-icon"></span>
        </button>

        <div class="collapse navbar-collapse" [class.show]="menuOpen">
          <div class="navbar-nav ms-auto align-items-lg-center gap-lg-2">
            <a class="nav-link" routerLink="/products" routerLinkActive="active" (click)="menuOpen = false">Catalog</a>
            @if (auth.currentUser$ | async; as user) {
              <a class="nav-link" routerLink="/my-orders" routerLinkActive="active" (click)="menuOpen = false">My Orders</a>
              @if (user.role === 'VENDOR') {
                <a class="nav-link" routerLink="/vendor/dashboard" (click)="menuOpen = false">Vendor Portal</a>
              }
              @if (user.role === 'ADMIN') {
                <a class="nav-link" routerLink="/admin" routerLinkActive="active" (click)="menuOpen = false">Admin Dashboard</a>
              }
              <div class="user-chip ms-lg-2">
                <span class="user-email">{{ user.email }}</span>
                <span class="role-pill">ROLE_{{ user.role }}</span>
              </div>
              <button class="btn btn-sm btn-outline-secondary ms-lg-2" type="button" (click)="logout()">Logout</button>
            } @else {
              <a class="nav-link" routerLink="/login" routerLinkActive="active" (click)="menuOpen = false">Login</a>
              <a class="btn btn-primary btn-sm px-3 ms-lg-2" routerLink="/register" (click)="menuOpen = false">Create account</a>
            }
          </div>
        </div>
      </div>
    </nav>
  `,
  styles: [`
    .navbar { min-height: 72px; }
    .navbar-brand { color: #172554; letter-spacing: -0.04em; }
    .brand-mark { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 10px; background: #3157d5; color: #fff; font-weight: 800; }
    .brand-light { color: #3157d5; margin-left: 3px; }
    .nav-link { color: #526078; font-weight: 600; }
    .nav-link.active { color: #3157d5; }
    .user-chip { display: flex; align-items: center; gap: 8px; padding: 6px 10px; border: 1px solid #e6eaf0; border-radius: 999px; }
    .user-email { max-width: 170px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #344054; font-size: 12px; }
    .role-pill { border-radius: 999px; padding: 4px 8px; background: #edf2ff; color: #3157b7; font-size: 10px; font-weight: 800; }
    @media (max-width: 991px) { .user-chip { width: fit-content; margin: 8px 0; } }
  `]
})
export class NavbarComponent {
  menuOpen = false;

  constructor(
    readonly auth: AuthService,
    private readonly router: Router,
    private readonly toast: ToastService
  ) {}

  logout(): void {
    this.auth.logout();
    this.menuOpen = false;
    void this.router.navigate(['/products']);
    this.toast.show('You have been logged out.', 'info');
  }
}
