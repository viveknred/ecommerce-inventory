import { CurrencyPipe } from '@angular/common';
import { Component, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { VendorDashboard } from '../../core/models/vendor.model';
import { VendorNotificationService } from '../../core/services/vendor-notification.service';
import { VendorService } from '../../core/services/vendor.service';
import { readHttpError } from '../../core/utils/http-error';

@Component({
  selector: 'app-vendor-dashboard',
  standalone: true,
  imports: [CurrencyPipe, RouterLink],
  template: `
    <h1 class="page-heading h3 mb-1">Dashboard</h1>
    <p class="muted mb-4">How your store is doing right now.</p>

    @if (errorMessage()) {
      <div class="alert alert-danger" role="alert">{{ errorMessage() }}</div>
    }

    @if (summary(); as kpi) {
      <div class="row g-3">
        <div class="col-sm-6 col-xl-3">
          <a class="surface-card kpi" routerLink="/vendor/products">
            <span class="kpi-label">Total products</span>
            <span class="kpi-value">{{ kpi.totalProducts }}</span>
            <span class="kpi-hint">Active in your catalogue</span>
          </a>
        </div>
        <div class="col-sm-6 col-xl-3">
          <a class="surface-card kpi" routerLink="/vendor/products">
            <span class="kpi-label">Low-stock alerts</span>
            <span class="kpi-value" [class.kpi-alert]="kpi.lowStockAlerts > 0">{{ kpi.lowStockAlerts }}</span>
            <span class="kpi-hint">Fewer than 5 units left</span>
          </a>
        </div>
        <div class="col-sm-6 col-xl-3">
          <a class="surface-card kpi" routerLink="/vendor/orders">
            <span class="kpi-label">Pending orders</span>
            <span class="kpi-value">{{ kpi.pendingOrders }}</span>
            <span class="kpi-hint">Waiting to be shipped</span>
          </a>
        </div>
        <div class="col-sm-6 col-xl-3">
          <a class="surface-card kpi" routerLink="/vendor/orders">
            <span class="kpi-label">Total revenue</span>
            <span class="kpi-value">{{ kpi.totalRevenue | currency: 'INR' : 'symbol' : '1.0-2' }}</span>
            <span class="kpi-hint">From delivered items</span>
          </a>
        </div>
      </div>
    } @else if (!errorMessage()) {
      <p class="muted">Loading...</p>
    }
  `,
  styles: [`
    .kpi { display: flex; flex-direction: column; height: 100%; padding: 20px; color: inherit; }
    .kpi:hover { border-color: #b7c5f0; }
    .kpi-label { color: #526078; font-size: 13px; font-weight: 600; }
    .kpi-value { margin: 8px 0 4px; color: var(--ink); font-size: 28px; font-weight: 800; overflow-wrap: anywhere; }
    .kpi-alert { color: #b42318; }
    .kpi-hint { color: var(--muted); font-size: 12px; }
  `]
})
export class VendorDashboardComponent {
  private readonly vendor = inject(VendorService);
  private readonly notifications = inject(VendorNotificationService);

  readonly summary = signal<VendorDashboard | null>(null);
  readonly errorMessage = signal('');

  constructor() {
    // Runs once on load and again whenever a new order arrives.
    effect(() => {
      this.notifications.latestOrder();
      untracked(() => this.load());
    });
  }

  private load(): void {
    this.vendor.getDashboard().subscribe({
      next: (summary) => {
        this.summary.set(summary);
        this.errorMessage.set('');
      },
      error: (error: unknown) =>
        this.errorMessage.set(readHttpError(error, 'The dashboard could not be loaded.'))
    });
  }
}
