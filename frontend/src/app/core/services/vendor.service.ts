import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Product, SpringPage } from '../models/product.model';
import {
  CsvImportReport,
  OrderItemStatus,
  ProductRequest,
  VendorDashboard,
  VendorOrderItem,
  VendorProfile,
  VendorProfileRequest,
  Webhook,
  WebhookEvent
} from '../models/vendor.model';

@Injectable({ providedIn: 'root' })
export class VendorService {
  private readonly http = inject(HttpClient);
  private readonly portalUrl = `${environment.apiUrl}/vendor`;
  private readonly productsUrl = `${environment.apiUrl}/products`;
  private readonly webhooksUrl = `${environment.apiUrl}/vendors/webhooks`;

  /** Shared so the sidebar shows a new name or logo as soon as it is saved. */
  readonly profile = signal<VendorProfile | null>(null);

  getDashboard(): Observable<VendorDashboard> {
    return this.http.get<VendorDashboard>(`${this.portalUrl}/dashboard`);
  }

  loadProfile(): Observable<VendorProfile> {
    return this.http
      .get<VendorProfile>(`${this.portalUrl}/profile`)
      .pipe(tap((profile) => this.profile.set(profile)));
  }

  updateProfile(request: VendorProfileRequest): Observable<VendorProfile> {
    return this.http
      .put<VendorProfile>(`${this.portalUrl}/profile`, request)
      .pipe(tap((profile) => this.profile.set(profile)));
  }

  uploadImage(file: File, category: 'vendors' | 'products'): Observable<string> {
    const params = new HttpParams().set('category', category);
    return this.http
      .post<{ url: string }>(`${environment.apiUrl}/media/upload`, this.toFormData(file), { params })
      .pipe(map((response) => response.url));
  }

  getProducts(page: number, size: number): Observable<SpringPage<Product>> {
    const params = new HttpParams().set('page', page).set('size', size).set('sort', 'id,desc');
    return this.http.get<SpringPage<Product>>(`${this.portalUrl}/products`, { params });
  }

  getProduct(id: number): Observable<Product> {
    return this.http.get<Product>(`${this.portalUrl}/products/${id}`);
  }

  createProduct(request: ProductRequest): Observable<Product> {
    return this.http.post<Product>(this.productsUrl, request);
  }

  updateProduct(id: number, request: ProductRequest): Observable<Product> {
    return this.http.put<Product>(`${this.productsUrl}/${id}`, request);
  }

  deleteProduct(id: number): Observable<void> {
    return this.http.delete<void>(`${this.productsUrl}/${id}`);
  }

  activateProduct(id: number): Observable<Product> {
    return this.http.patch<Product>(`${this.portalUrl}/products/${id}/active`, { active: true });
  }

  updateStock(id: number, stock: number): Observable<Product> {
    return this.http.patch<Product>(`${this.portalUrl}/products/${id}/stock`, { stock });
  }

  uploadCsv(file: File): Observable<CsvImportReport> {
    return this.http.post<CsvImportReport>(`${this.portalUrl}/products/bulk-upload`, this.toFormData(file));
  }

  getOrders(page: number, size: number, status: OrderItemStatus | ''): Observable<SpringPage<VendorOrderItem>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<SpringPage<VendorOrderItem>>(`${this.portalUrl}/orders`, { params });
  }

  updateOrderStatus(itemId: number, status: OrderItemStatus): Observable<VendorOrderItem> {
    return this.http.patch<VendorOrderItem>(`${this.portalUrl}/orders/items/${itemId}/status`, { status });
  }

  getWebhooks(): Observable<Webhook[]> {
    return this.http.get<Webhook[]>(this.webhooksUrl);
  }

  createWebhook(targetUrl: string, events: WebhookEvent[]): Observable<Webhook> {
    return this.http.post<Webhook>(this.webhooksUrl, { targetUrl, events });
  }

  setWebhookActive(id: number, active: boolean): Observable<Webhook> {
    return this.http.patch<Webhook>(`${this.webhooksUrl}/${id}`, { active });
  }

  deleteWebhook(id: number): Observable<void> {
    return this.http.delete<void>(`${this.webhooksUrl}/${id}`);
  }

  private toFormData(file: File): FormData {
    const data = new FormData();
    data.append('file', file);
    return data;
  }
}
