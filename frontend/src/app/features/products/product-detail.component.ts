import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Product } from '../../core/models/product.model';
import { ProductReviewsPage } from '../../core/models/review.model';
import { AuthService } from '../../core/services/auth.service';
import { ProductService } from '../../core/services/product.service';
import { ToastService } from '../../core/services/toast.service';
import { readHttpError } from '../../core/utils/http-error';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, DatePipe, RouterLink],
  template: `
    @if (loading) {
      <div class="surface-card loading-state"><div class="spinner-border text-primary" role="status"><span class="visually-hidden">Loading...</span></div><span class="muted">Loading product details...</span></div>
    } @else if (notFound) {
      <div class="empty-state text-center p-5">
        <div class="not-found-code">404</div>
        <h1 class="page-heading h3 mt-2">Product not found</h1>
        <p class="muted">This product may have been removed or the link is incorrect.</p>
        <a routerLink="/products" class="btn btn-primary">Return to catalogue</a>
      </div>
    } @else if (errorMessage) {
      <div class="alert alert-danger">{{ errorMessage }}</div>
      <a routerLink="/products" class="btn btn-outline-primary">Back to catalogue</a>
    } @else if (product) {
      <a routerLink="/products" class="back-link">← Back to catalogue</a>

      <section class="surface-card product-detail-card mt-3">
        <div class="row g-0">
          <div class="col-lg-5 detail-image-panel">
            <img [src]="imageFailed ? '/no-image.svg' : products.resolveMediaUrl(product.imageUrl)" [alt]="product.name" (error)="imageFailed = true">
          </div>
          <div class="col-lg-7 detail-info-panel">
            <span class="category-label">{{ product.category }}</span>
            <h1 class="page-heading h2 mt-3 mb-2">{{ product.name }}</h1>
            <div class="d-flex align-items-center gap-2 mb-3">
              <span class="star-rating">{{ product.ratingAverage > 0 ? '★'.repeat(5) : '☆☆☆☆☆' }}</span>
              <span class="small fw-semibold">{{ product.ratingAverage > 0 ? (product.ratingAverage | number:'1.1-1') : 'No ratings yet' }}</span>
              <span class="muted small">({{ product.reviewCount }} reviews)</span>
            </div>
            <div class="detail-price">{{ product.price | currency:'INR':'symbol':'1.0-2' }}</div>
            <div class="stock-pill" [class.stock-empty]="product.stock <= 0">
              <span class="stock-dot"></span>
              {{ product.stock > 0 ? 'In stock · ' + product.stock + ' available' : 'Out of Stock' }}
            </div>
            @if (product.stock > 0 && auth.hasRole('CUSTOMER')) {
              <div class="d-flex align-items-end gap-2 mt-3">
                <div>
                  <label class="form-label" for="order-quantity">Quantity</label>
                  <input #quantity id="order-quantity" type="number" class="form-control order-quantity" value="1" min="1" [max]="product.stock">
                </div>
                <button type="button" class="btn btn-primary order-button" [disabled]="ordering" (click)="placeOrder(quantity.valueAsNumber)">{{ ordering ? 'Placing order...' : 'Place order' }}</button>
              </div>
            }
            <div class="detail-divider"></div>
            <h2 class="h6 fw-bold">Product description</h2>
            <p class="muted description-text">{{ product.description || 'No description has been added for this product yet.' }}</p>
            <div class="vendor-box">
              <div class="vendor-avatar">{{ (product.vendorName || 'M').charAt(0).toUpperCase() }}</div>
              <div>
                <div class="small muted">Sold and supplied by</div>
                <div class="fw-bold">{{ product.vendorName || 'Marketplace seller' }}</div>
                @if (product.vendorId) {
                  <div class="small muted">Vendor #{{ product.vendorId }}</div>
                }
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="mt-5">
        <div class="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
          <div>
            <span class="eyebrow">CUSTOMER FEEDBACK</span>
            <h2 class="page-heading h3 mt-1 mb-0">Reviews and ratings</h2>
          </div>
          @if (reviews) {
            <div class="reviews-summary"><span class="summary-rating">{{ reviews.averageRating | number:'1.1-1' }}</span><span class="star-rating">★★★★★</span><span class="muted small">{{ reviews.totalReviews }} reviews</span></div>
          }
        </div>

        @if (reviewsLoading) {
          <div class="surface-card p-4 muted">Loading reviews...</div>
        } @else if (!reviews || reviews.totalReviews === 0) {
          <div class="empty-state p-4 text-center muted">No customer reviews have been added for this product yet.</div>
        } @else {
          <div class="row g-3">
            <div class="col-lg-4">
              <div class="surface-card rating-breakdown">
                <div class="text-center mb-3">
                  <div class="big-rating">{{ reviews.averageRating | number:'1.1-1' }}</div>
                  <div class="star-rating fs-5">★★★★★</div>
                  <div class="muted small">Based on {{ reviews.totalReviews }} reviews</div>
                </div>
                @for (rating of [5, 4, 3, 2, 1]; track rating) {
                  <div class="breakdown-row">
                    <span>{{ rating }} ★</span>
                    <div class="progress flex-grow-1"><div class="progress-bar" [style.width.%]="ratingPercent(rating)"></div></div>
                    <span class="muted">{{ reviews.ratingBreakdown[rating] || 0 }}</span>
                  </div>
                }
              </div>
            </div>
            <div class="col-lg-8">
              <div class="d-flex flex-column gap-3">
                @for (review of reviews.reviews; track review.id) {
                  <article class="surface-card review-card">
                    <div class="d-flex justify-content-between align-items-start gap-2">
                      <div>
                        <div class="fw-bold">{{ review.userName }}</div>
                        <div class="star-rating">{{ '★'.repeat(review.rating) }}<span class="empty-stars">{{ '☆'.repeat(5 - review.rating) }}</span></div>
                      </div>
                      <time class="muted small">{{ review.createdAt | date:'mediumDate' }}</time>
                    </div>
                    <p class="review-comment mt-3 mb-0">{{ review.comment }}</p>
                    @if (review.imageUrl) {
                      <img class="review-image mt-3" [src]="products.resolveMediaUrl(review.imageUrl)" alt="Customer review attachment">
                    }
                  </article>
                }
              </div>
              @if (reviews.totalPages > 1) {
                <div class="d-flex justify-content-between align-items-center mt-3">
                  <span class="muted small">Page {{ reviewPage + 1 }} of {{ reviews.totalPages }}</span>
                  <div class="d-flex gap-2">
                    <button class="btn btn-sm btn-outline-secondary" [disabled]="reviewPage === 0" (click)="loadReviews(reviewPage - 1)">Previous</button>
                    <button class="btn btn-sm btn-outline-secondary" [disabled]="reviewPage >= reviews.totalPages - 1" (click)="loadReviews(reviewPage + 1)">Next</button>
                  </div>
                </div>
              }
            </div>
          </div>
        }
      </section>
    }
  `,
  styles: [`
    .back-link { color: #3157d5; font-weight: 700; font-size: 13px; }
    .product-detail-card { overflow: hidden; }
    .detail-image-panel { display: grid; place-items: center; min-height: 420px; padding: 36px; background: #f8f9fc; }
    .detail-image-panel img { width: 100%; max-height: 390px; object-fit: contain; }
    .detail-info-panel { padding: 38px; }
    .category-label { color: #3157b7; background: #edf2ff; border-radius: 7px; padding: 6px 10px; font-size: 11px; font-weight: 800; }
    .detail-price { color: #172554; font-size: 30px; font-weight: 850; letter-spacing: -.04em; }
    .stock-pill { display: inline-flex; align-items: center; gap: 8px; margin-top: 13px; padding: 7px 11px; border-radius: 999px; background: #ecfdf3; color: #15803d; font-size: 12px; font-weight: 700; }
    .stock-pill.stock-empty { background: #fef3f2; color: #b42318; }
    .stock-dot { width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
    .order-quantity { width: 96px; }
    .order-button { min-height: 44px; }
    .detail-divider { height: 1px; margin: 24px 0; background: #e6eaf0; }
    .description-text { line-height: 1.75; white-space: pre-line; }
    .vendor-box { display: flex; align-items: center; gap: 12px; margin-top: 24px; padding: 14px; border: 1px solid #e6eaf0; border-radius: 12px; }
    .vendor-avatar { display: grid; place-items: center; width: 42px; height: 42px; flex: 0 0 42px; border-radius: 12px; background: #edf2ff; color: #3157d5; font-size: 18px; font-weight: 800; }
    .eyebrow { color: #3157d5; font-size: 11px; font-weight: 800; letter-spacing: .14em; }
    .reviews-summary { display: flex; align-items: center; gap: 8px; }
    .summary-rating { color: #172554; font-size: 24px; font-weight: 800; }
    .rating-breakdown { padding: 22px; }
    .big-rating { color: #172554; font-size: 42px; font-weight: 850; line-height: 1.1; }
    .breakdown-row { display: flex; align-items: center; gap: 9px; margin-top: 10px; font-size: 11px; }
    .breakdown-row .progress { height: 7px; background: #edf0f5; }
    .breakdown-row .progress-bar { background: #e6a32b; }
    .review-card { padding: 20px; }
    .review-comment { color: #475467; line-height: 1.65; white-space: pre-line; }
    .empty-stars { color: #d0d5dd; }
    .review-image { max-width: 160px; max-height: 130px; border-radius: 10px; object-fit: cover; }
    .loading-state { min-height: 260px; display: flex; align-items: center; justify-content: center; gap: 14px; }
    .not-found-code { color: #3157d5; font-size: 60px; font-weight: 900; letter-spacing: -.06em; }
    @media (max-width: 767px) { .detail-image-panel { min-height: 280px; padding: 24px; } .detail-info-panel { padding: 24px; } }
  `]
})
export class ProductDetailComponent implements OnInit {
  product: Product | null = null;
  reviews: ProductReviewsPage | null = null;
  loading = true;
  reviewsLoading = false;
  notFound = false;
  imageFailed = false;
  ordering = false;
  errorMessage = '';
  reviewPage = 0;
  private productId = 0;
  private readonly reviewPageSize = 5;

  constructor(
    private readonly route: ActivatedRoute,
    readonly products: ProductService,
    readonly auth: AuthService,
    private readonly toast: ToastService,
    private readonly changeDetector: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      this.productId = Number(params.get('id'));
      this.loadProduct();
    });
  }

  ratingPercent(rating: number): number {
    if (!this.reviews || this.reviews.totalReviews === 0) {
      return 0;
    }
    return ((this.reviews.ratingBreakdown[rating] || 0) / this.reviews.totalReviews) * 100;
  }

  loadReviews(page: number): void {
    if (!this.productId) {
      return;
    }
    this.reviewPage = page;
    this.reviewsLoading = true;
    this.changeDetector.detectChanges();
    this.products.getProductReviews(this.productId, page, this.reviewPageSize).subscribe({
      next: (response) => {
        this.reviews = response;
        this.reviewsLoading = false;
        this.changeDetector.detectChanges();
      },
      error: () => {
        this.reviews = null;
        this.reviewsLoading = false;
        this.changeDetector.detectChanges();
      }
    });
  }

  placeOrder(quantity: number): void {
    const product = this.product;
    const userId = this.auth.getCurrentUser()?.id;
    if (!product || this.ordering) {
      return;
    }
    if (!userId) {
      this.toast.show('Please sign in again to place an order.', 'error');
      return;
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > product.stock) {
      this.toast.show(`Choose a quantity between 1 and ${product.stock}.`, 'error');
      return;
    }

    this.ordering = true;
    this.products.placeOrder(userId, product.id, quantity).subscribe({
      next: (order) => {
        this.ordering = false;
        this.toast.show(`Order #${order.id} placed.`);
        this.loadProduct();
      },
      error: (error: unknown) => {
        this.ordering = false;
        this.toast.show(readHttpError(error, 'Your order could not be placed.'), 'error');
        this.changeDetector.detectChanges();
      }
    });
  }

  private loadProduct(): void {
    this.loading = true;
    this.notFound = false;
    this.errorMessage = '';
    this.product = null;
    this.reviews = null;
    this.imageFailed = false;
    this.reviewPage = 0;
    this.changeDetector.detectChanges();

    if (!Number.isInteger(this.productId) || this.productId <= 0) {
      this.loading = false;
      this.notFound = true;
      this.changeDetector.detectChanges();
      return;
    }

    this.products.getProductById(this.productId).subscribe({
      next: (product) => {
        this.product = product;
        this.loading = false;
        this.changeDetector.detectChanges();
        this.loadReviews(0);
      },
      error: (error: unknown) => {
        this.loading = false;
        const response = error as { status?: number; error?: { message?: string } };
        if (response.status === 404) {
          this.notFound = true;
        } else {
          this.errorMessage = response.error?.message || 'Unable to load this product. Please try again.';
        }
        this.changeDetector.detectChanges();
      }
    });
  }
}
