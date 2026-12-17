import { CurrencyPipe } from '@angular/common';
import { Component, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Product, SpringPage } from '../../core/models/product.model';
import { ProductService } from '../../core/services/product.service';
import { ToastService } from '../../core/services/toast.service';
import { VendorNotificationService } from '../../core/services/vendor-notification.service';
import { VendorService } from '../../core/services/vendor.service';
import { readHttpError } from '../../core/utils/http-error';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { PagerComponent } from './pager.component';
import { VendorCsvUploadComponent } from './vendor-csv-upload.component';

@Component({
  selector: 'app-vendor-products',
  standalone: true,
  imports: [ConfirmDialogComponent, CurrencyPipe, PagerComponent, RouterLink, VendorCsvUploadComponent],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
      <h1 class="page-heading h3 mb-0">Products</h1>
      <div class="d-flex gap-2">
        <button type="button" class="btn btn-outline-secondary" [attr.aria-expanded]="csvOpen()" (click)="csvOpen.set(!csvOpen())">Bulk CSV upload</button>
        <a class="btn btn-primary" routerLink="/vendor/products/new">Add product</a>
      </div>
    </div>

    @if (csvOpen()) {
      <app-vendor-csv-upload (imported)="load(0)"></app-vendor-csv-upload>
    }

    @if (errorMessage()) {
      <div class="alert alert-danger" role="alert">{{ errorMessage() }}</div>
    }

    @if (page(); as current) {
      <div class="surface-card overflow-hidden">
        @if (current.totalElements === 0) {
          <p class="muted text-center p-5 mb-0">You have no products yet. Add one, or import a CSV file.</p>
        } @else {
          <div class="table-responsive">
            <table class="table data-table">
              <thead>
                <tr><th>Image</th><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                @for (product of current.content; track product.id) {
                  <tr>
                    <td><img class="thumbnail" [src]="media.resolveMediaUrl(product.imageUrl)" [alt]="product.name"></td>
                    <td class="fw-semibold">{{ product.name }}</td>
                    <td>{{ product.category }}</td>
                    <td>{{ product.price | currency: 'INR' : 'symbol' : '1.0-2' }}</td>
                    <td>
                      <div class="stock-control">
                        <input #stock type="number" min="0" step="1" class="form-control form-control-sm" [value]="product.stock" [attr.aria-label]="'Stock of ' + product.name" (keyup.enter)="saveStock(product, stock)">
                        <button type="button" class="btn btn-sm btn-outline-secondary" [disabled]="busyId() === product.id" (click)="saveStock(product, stock)">Set</button>
                      </div>
                      @if (product.stock < 5) {
                        <span class="error-text">{{ product.stock === 0 ? 'Out of Stock' : 'Low stock' }}</span>
                      }
                    </td>
                    <td>
                      <span class="status-badge" [class.status-badge-good]="product.isActive" [class.status-badge-bad]="!product.isActive">{{ product.isActive ? 'Active' : 'Inactive' }}</span>
                    </td>
                    <td>
                      <div class="d-flex gap-2">
                        <a class="btn btn-sm btn-outline-secondary" [routerLink]="['/vendor/products', product.id, 'edit']">Edit</a>
                        @if (product.isActive) {
                          <button type="button" class="btn btn-sm btn-outline-danger" [disabled]="busyId() === product.id" (click)="confirmDelete(product)">Delete</button>
                        } @else {
                          <button type="button" class="btn btn-sm btn-outline-secondary" [disabled]="busyId() === product.id" (click)="activate(product)">Activate</button>
                        }
                      </div>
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
    .thumbnail { width: 46px; height: 46px; border-radius: 9px; background: #f2f4f7; object-fit: contain; }
    .stock-control { display: flex; gap: 6px; width: 136px; }
    .stock-control input { min-height: 32px; }
  `]
})
export class VendorProductsComponent {
  readonly media = inject(ProductService);
  private readonly vendor = inject(VendorService);
  private readonly notifications = inject(VendorNotificationService);
  private readonly toast = inject(ToastService);
  private readonly confirmDialog = viewChild.required(ConfirmDialogComponent);

  readonly page = signal<SpringPage<Product> | null>(null);
  readonly errorMessage = signal('');
  readonly busyId = signal<number | null>(null);
  readonly csvOpen = signal(false);

  constructor() {
    // Runs once on load and again whenever a new order changes the stock.
    effect(() => {
      this.notifications.latestOrder();
      untracked(() => this.load(this.page()?.number ?? 0));
    });
  }

  load(page: number): void {
    this.vendor.getProducts(page, 10).subscribe({
      next: (response) => {
        this.page.set(response);
        this.errorMessage.set('');
      },
      error: (error: unknown) =>
        this.errorMessage.set(readHttpError(error, 'Your products could not be loaded.'))
    });
  }

  saveStock(product: Product, input: HTMLInputElement): void {
    const stock = input.valueAsNumber;
    if (!Number.isInteger(stock) || stock < 0) {
      this.toast.show('Stock must be a whole number of 0 or more.', 'error');
      input.value = String(product.stock);
      return;
    }

    this.busyId.set(product.id);
    this.vendor.updateStock(product.id, stock).subscribe({
      next: (updated) => {
        this.replace(updated);
        this.toast.show(`Stock of ${updated.name} is now ${updated.stock}.`);
      },
      error: (error: unknown) => this.fail(error, 'The stock could not be updated.')
    });
  }

  confirmDelete(product: Product): void {
    this.confirmDialog().open({
      title: `Delete ${product.name}?`,
      message: 'It disappears from the public catalogue. Past orders keep it, and you can activate it again later.',
      confirmLabel: 'Delete product',
      onConfirm: () => {
        this.busyId.set(product.id);
        this.vendor.deleteProduct(product.id).subscribe({
          next: () => {
            this.replace({ ...product, isActive: false });
            this.toast.show(`${product.name} was deleted.`);
          },
          error: (error: unknown) => this.fail(error, 'The product could not be deleted.')
        });
      }
    });
  }

  activate(product: Product): void {
    this.busyId.set(product.id);
    this.vendor.activateProduct(product.id).subscribe({
      next: (updated) => {
        this.replace(updated);
        this.toast.show(`${updated.name} is visible in the catalogue again.`);
      },
      error: (error: unknown) => this.fail(error, 'The product could not be activated.')
    });
  }

  private replace(updated: Product): void {
    this.busyId.set(null);
    this.page.update((page) =>
      page && {
        ...page,
        content: page.content.map((product) => (product.id === updated.id ? updated : product))
      }
    );
  }

  private fail(error: unknown, fallback: string): void {
    this.busyId.set(null);
    this.toast.show(readHttpError(error, fallback), 'error');
  }
}
