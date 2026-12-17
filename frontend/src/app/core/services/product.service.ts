import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Product, ProductQuery, SpringPage } from '../models/product.model';
import { ProductReviewsPage } from '../models/review.model';

@Injectable({ providedIn: 'root' })
export class ProductService {
  constructor(private readonly http: HttpClient) {}

  getProducts(query: ProductQuery): Observable<SpringPage<Product>> {
    let params = new HttpParams()
      .set('page', query.page)
      .set('size', query.size);

    if (query.category) {
      params = params.set('category', query.category);
    }
    if (query.minPrice !== null && query.minPrice !== undefined) {
      params = params.set('minPrice', query.minPrice);
    }
    if (query.maxPrice !== null && query.maxPrice !== undefined) {
      params = params.set('maxPrice', query.maxPrice);
    }
    if (query.inStock) {
      params = params.set('inStock', true);
    }
    if (query.sort) {
      params = params.append('sort', query.sort);
    }

    return this.http.get<SpringPage<Product>>(`${environment.apiUrl}/products`, { params });
  }

  getProductById(id: number): Observable<Product> {
    return this.http.get<Product>(`${environment.apiUrl}/products/${id}`);
  }

  getProductReviews(id: number, page: number, size: number): Observable<ProductReviewsPage> {
    const params = new HttpParams()
      .set('page', page)
      .set('size', size)
      .append('sort', 'createdAt,desc');

    return this.http.get<ProductReviewsPage>(`${environment.apiUrl}/products/${id}/reviews`, { params });
  }

  placeOrder(userId: number, productId: number, quantity: number): Observable<{ id: number }> {
    return this.http.post<{ id: number }>(`${environment.apiUrl}/orders`, {
      userId,
      items: [{ productId, quantity }]
    });
  }

  resolveMediaUrl(path: string | null | undefined): string {
    if (!path) {
      return '/no-image.svg';
    }
    if (/^https?:\/\//i.test(path)) {
      return path;
    }
    return `${environment.serverUrl}${path.startsWith('/') ? '' : '/'}${path}`;
  }
}
