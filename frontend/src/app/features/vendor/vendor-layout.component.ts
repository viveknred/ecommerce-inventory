import { CurrencyPipe } from '@angular/common';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ProductService } from '../../core/services/product.service';
import { ToastService } from '../../core/services/toast.service';
import { VendorNotificationService } from '../../core/services/vendor-notification.service';
import { VendorService } from '../../core/services/vendor.service';

@Component({
  selector: 'app-vendor-layout',
  standalone: true,
  imports: [CurrencyPipe, RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <div class="portal">
      <aside class="sidebar" [class.open]="menuOpen()">
        <div class="store">
          @if (vendor.profile()?.logoUrl; as logo) {
            <img class="store-logo" [src]="media.resolveMediaUrl(logo)" alt="Store logo">
          } @else {
            <span class="store-logo store-initial">{{ (vendor.profile()?.businessName || 'V').charAt(0).toUpperCase() }}</span>
          }
          <div class="store-text">
            <div class="store-name">{{ vendor.profile()?.businessName || 'Vendor Portal' }}</div>
            <div class="store-role">ROLE_VENDOR</div>
          </div>
        </div>

        <nav aria-label="Vendor portal">
          @for (link of links; track link.path) {
            <a [routerLink]="link.path" routerLinkActive="active" (click)="menuOpen.set(false)">{{ link.label }}</a>
          }
        </nav>

        <div class="sidebar-footer">
          <a routerLink="/products">View storefront</a>
          <button type="button" (click)="logout()">Logout</button>
        </div>
      </aside>

      <div class="content">
        <header class="topbar">
          <button type="button" class="btn btn-light btn-sm menu-button" [attr.aria-expanded]="menuOpen()" (click)="menuOpen.set(!menuOpen())">Menu</button>
          <span class="live" [class.live-on]="notifications.connected()">
            {{ notifications.connected() ? 'Live alerts on' : 'Connecting to live alerts...' }}
          </span>
        </header>

        @if (notifications.latestOrder(); as order) {
          <div class="order-banner" role="alert">
            <div>
              <strong>New order #{{ order.orderId }}</strong>
              <span> · {{ order.products.join(', ') }} · {{ order.total | currency: 'INR' : 'symbol' : '1.0-2' }}</span>
            </div>
            <div class="d-flex gap-2">
              <a class="btn btn-sm btn-light" routerLink="/vendor/orders" (click)="notifications.dismiss()">View orders</a>
              <button type="button" class="btn btn-sm btn-outline-light" (click)="notifications.dismiss()">Dismiss</button>
            </div>
          </div>
        }

        <main class="portal-main">
          <router-outlet></router-outlet>
        </main>
      </div>
    </div>
  `,
  styles: [`
    .portal { display: flex; min-height: 100vh; }
    .sidebar { position: sticky; top: 0; display: flex; flex-direction: column; flex: 0 0 240px; height: 100vh; padding: 22px 14px; background: #172554; color: #fff; }
    .store { display: flex; align-items: center; gap: 12px; padding: 0 8px 20px; border-bottom: 1px solid rgba(255, 255, 255, .14); }
    .store-logo { width: 42px; height: 42px; flex: 0 0 42px; border-radius: 12px; background: #fff; object-fit: contain; }
    .store-initial { display: grid; place-items: center; color: #3157d5; font-weight: 800; }
    .store-text { min-width: 0; }
    .store-name { overflow: hidden; font-weight: 700; text-overflow: ellipsis; white-space: nowrap; }
    .store-role { color: #b6c4ee; font-size: 10px; font-weight: 700; }
    nav { display: grid; gap: 4px; margin-top: 18px; }
    nav a, .sidebar-footer a, .sidebar-footer button { display: block; width: 100%; padding: 10px 12px; border: 0; border-radius: 10px; background: transparent; color: #d5def8; font-size: 14px; font-weight: 600; text-align: left; }
    nav a:hover, .sidebar-footer a:hover, .sidebar-footer button:hover { background: rgba(255, 255, 255, .08); color: #fff; }
    nav a.active { background: #3157d5; color: #fff; }
    .sidebar-footer { margin-top: auto; }
    .content { flex: 1 1 auto; min-width: 0; }
    .topbar { display: flex; align-items: center; justify-content: flex-end; min-height: 56px; padding: 0 28px; border-bottom: 1px solid var(--line); background: #fff; }
    .menu-button { display: none; margin-right: auto; }
    .live { color: var(--muted); font-size: 12px; font-weight: 600; }
    .live-on { color: #16743a; }
    .order-banner { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 28px; background: #3157d5; color: #fff; }
    .portal-main { max-width: 1240px; padding: 28px; }
    @media (max-width: 991px) {
      .sidebar { position: fixed; z-index: 1050; left: -240px; width: 240px; transition: left .2s ease; }
      .sidebar.open { left: 0; box-shadow: 0 0 0 100vmax rgba(15, 23, 42, .4); }
      .sidebar.open ~ .content .menu-button { position: relative; left: 236px; z-index: 1051; }
      .menu-button { display: inline-block; }
      .topbar, .order-banner { padding-left: 16px; padding-right: 16px; }
      .portal-main { padding: 20px 16px; }
    }
    @media (prefers-reduced-motion: reduce) { .sidebar { transition: none; } }
  `]
})
export class VendorLayoutComponent implements OnInit, OnDestroy {
  readonly vendor = inject(VendorService);
  readonly notifications = inject(VendorNotificationService);
  readonly media = inject(ProductService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly menuOpen = signal(false);
  readonly links = [
    { path: '/vendor/dashboard', label: 'Dashboard' },
    { path: '/vendor/products', label: 'Products' },
    { path: '/vendor/orders', label: 'Orders' },
    { path: '/vendor/webhooks', label: 'Webhooks' },
    { path: '/vendor/profile', label: 'Store profile' }
  ];

  ngOnInit(): void {
    this.vendor.loadProfile().subscribe({
      error: () => this.toast.show('Your store profile could not be loaded.', 'error')
    });
    this.notifications.connect();
  }

  ngOnDestroy(): void {
    this.notifications.disconnect();
    this.vendor.profile.set(null);
  }

  logout(): void {
    this.auth.logout();
    void this.router.navigate(['/login']);
    this.toast.show('You have been logged out.', 'info');
  }
}
