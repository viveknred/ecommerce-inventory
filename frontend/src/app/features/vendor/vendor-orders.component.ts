import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { SpringPage } from '../../core/models/product.model';
import { ORDER_ITEM_STATUSES, OrderItemStatus, VendorOrderItem } from '../../core/models/vendor.model';
import { ToastService } from '../../core/services/toast.service';
import { VendorNotificationService } from '../../core/services/vendor-notification.service';
import { VendorService } from '../../core/services/vendor.service';
import { readHttpError } from '../../core/utils/http-error';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { PagerComponent } from './pager.component';

@Component({
  selector: 'app-vendor-orders',
  standalone: true,
  imports: [ConfirmDialogComponent, CurrencyPipe, DatePipe, PagerComponent],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
      <h1 class="page-heading h3 mb-0">Orders</h1>
      <select class="form-select status-filter" aria-label="Filter by status" (change)="applyFilter($event)">
        <option value="">All statuses</option>
        @for (status of statuses; track status) {
          <option [value]="status">{{ label(status) }}</option>
        }
      </select>
    </div>

    @if (errorMessage()) {
      <div class="alert alert-danger" role="alert">{{ errorMessage() }}</div>
    }

    @if (page(); as current) {
      <div class="surface-card overflow-hidden">
        @if (current.totalElements === 0) {
          <p class="muted text-center p-5 mb-0">No order items to show.</p>
        } @else {
          <div class="table-responsive">
            <table class="table data-table">
              <thead>
                <tr>
                  <th>Order ID</th><th>Customer email</th><th>Product</th><th>Quantity</th>
                  <th>Line total</th><th>Current status</th><th>Last updated</th><th>Update status</th>
                </tr>
              </thead>
              <tbody>
                @for (item of current.content; track item.id) {
                  <tr>
                    <td class="fw-semibold">#{{ item.orderId }}</td>
                    <td>{{ item.customerEmail }}</td>
                    <td>{{ item.productName }}</td>
                    <td>{{ item.quantity }}</td>
                    <td>{{ item.lineTotal | currency: 'INR' : 'symbol' : '1.0-2' }}</td>
                    <td>
                      <span class="status-badge" [class.status-badge-good]="item.status === 'DELIVERED'" [class.status-badge-bad]="item.status === 'CANCELLED'">{{ item.status }}</span>
                    </td>
                    <td class="text-nowrap">{{ item.updatedAt | date: 'd MMM y, HH:mm' }}</td>
                    <td>
                      <select #control class="form-select form-select-sm status-select" [attr.aria-label]="'Update status of order ' + item.orderId + ', ' + item.productName" [disabled]="busyId() === item.id" (change)="requestUpdate(item, control)">
                        @for (status of statuses; track status) {
                          <option [value]="status" [selected]="status === item.status" [disabled]="!item.allowedTransitions.includes(status)">{{ label(status) }}</option>
                        }
                      </select>
                      @if (item.allowedTransitions.length === 0) {
                        <span class="small muted">Final</span>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <app-pager [page]="current" (goTo)="load($event)"></app-pager>
        }
      </div>
    } @else if (!errorMessage()) {
      <p class="muted">Loading...</p>
    }

    <app-confirm-dialog></app-confirm-dialog>
  `,
  styles: [`
    .status-filter { width: 200px; }
    .status-select { min-width: 158px; min-height: 34px; }
  `]
})
export class VendorOrdersComponent {
  private readonly vendor = inject(VendorService);
  private readonly notifications = inject(VendorNotificationService);
  private readonly toast = inject(ToastService);
  private readonly confirmDialog = viewChild.required(ConfirmDialogComponent);

  readonly statuses = ORDER_ITEM_STATUSES;
  readonly page = signal<SpringPage<VendorOrderItem> | null>(null);
  readonly errorMessage = signal('');
  readonly busyId = signal<number | null>(null);
  private filter: OrderItemStatus | '' = '';

  constructor() {
    // Runs once on load and again whenever a new order arrives.
    effect(() => {
      this.notifications.latestOrder();
      untracked(() => this.load(this.page()?.number ?? 0));
    });
  }

  load(page: number): void {
    this.vendor.getOrders(page, 10, this.filter).subscribe({
      next: (response) => {
        this.page.set(response);
        this.errorMessage.set('');
      },
      error: (error: unknown) =>
        this.errorMessage.set(readHttpError(error, 'Your orders could not be loaded.'))
    });
  }

  applyFilter(event: Event): void {
    this.filter = (event.target as HTMLSelectElement).value as OrderItemStatus | '';
    this.load(0);
  }

  requestUpdate(item: VendorOrderItem, control: HTMLSelectElement): void {
    const status = control.value as OrderItemStatus;
    if (status !== 'CANCELLED') {
      this.update(item, status, control);
      return;
    }

    this.confirmDialog().open({
      title: `Cancel ${item.productName}?`,
      message: `Order #${item.orderId}: the stock is restored and the customer is notified. This cannot be undone.`,
      confirmLabel: 'Cancel item',
      onConfirm: () => this.update(item, status, control),
      onCancel: () => (control.value = item.status)
    });
  }

  label(status: OrderItemStatus): string {
    const text = status.replaceAll('_', ' ').toLowerCase();
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  private update(item: VendorOrderItem, status: OrderItemStatus, control: HTMLSelectElement): void {
    this.busyId.set(item.id);
    this.vendor.updateOrderStatus(item.id, status).subscribe({
      next: (updated) => {
        this.busyId.set(null);
        this.page.update((page) =>
          page && { ...page, content: page.content.map((row) => (row.id === updated.id ? updated : row)) }
        );
        this.toast.show(`Order #${updated.orderId}: ${updated.productName} is now ${this.label(updated.status).toLowerCase()}.`);
      },
      error: (error: unknown) => {
        this.busyId.set(null);
        control.value = item.status;
        this.toast.show(readHttpError(error, 'The status could not be updated.'), 'error');
      }
    });
  }
}
