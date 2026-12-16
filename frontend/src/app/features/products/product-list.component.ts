import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Product } from '../../core/models/product.model';
import { ProductService } from '../../core/services/product.service';
import { ProductCardComponent } from './product-card.component';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, ProductCardComponent],
  template: `
    <section class="catalog-header d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
      <div>
        <span class="eyebrow">THE MARKETPLACE</span>
        <h1 class="page-heading display-6 mt-2 mb-2">Discover products</h1>
        <p class="muted mb-0">Explore the catalogue and find the right product for you.</p>
      </div>
      <div class="catalog-total">{{ totalElements }} products available</div>
    </section>

    <div class="row g-4 align-items-start">
      <aside class="col-lg-3">
        <div class="surface-card filter-panel">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <h2 class="h6 fw-bold mb-0">Filters</h2>
            <button type="button" class="btn btn-link btn-sm p-0 text-decoration-none" (click)="resetFilters()">Reset</button>
          </div>

          <form [formGroup]="filterForm" (ngSubmit)="applyFilters()">
            <div class="mb-3">
              <label class="form-label" for="filter-category">Category</label>
              <select id="filter-category" class="form-select" formControlName="category">
                <option value="">All categories</option>
                @for (category of categories; track category) {
                  <option [value]="category">{{ category }}</option>
                }
              </select>
            </div>

            <div class="mb-3">
              <label class="form-label">Price range (₹)</label>
              <div class="row g-2">
                <div class="col-6">
                  <input class="form-control" type="number" min="0" formControlName="minPrice" placeholder="Min" aria-label="Minimum price">
                </div>
                <div class="col-6">
                  <input class="form-control" type="number" min="0" formControlName="maxPrice" placeholder="Max" aria-label="Maximum price">
                </div>
              </div>
              @if (priceRangeInvalid) {
                <div class="error-text mt-1">Maximum price must be greater than or equal to minimum price.</div>
              }
            </div>

            <div class="form-check form-switch mb-4">
              <input id="filter-stock" class="form-check-input" type="checkbox" formControlName="inStock">
              <label class="form-check-label" for="filter-stock">In stock only</label>
            </div>

            <div class="mb-3">
              <label class="form-label" for="filter-sort">Sort by</label>
              <select id="filter-sort" class="form-select" formControlName="sort">
                <option value="name,asc">Name: A to Z</option>
                <option value="price,asc">Price: Low to High</option>
                <option value="price,desc">Price: High to Low</option>
                <option value="ratingAverage,desc">Top rated</option>
              </select>
            </div>

            <button type="submit" class="btn btn-primary w-100" [disabled]="priceRangeInvalid">Apply filters</button>
          </form>
        </div>
      </aside>

      <section class="col-lg-9">
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <div class="muted small">Showing {{ products.length }} of {{ totalElements }} products</div>
          <div class="d-flex align-items-center gap-2">
            <label class="small muted" for="page-size">Show</label>
            <select id="page-size" class="form-select form-select-sm page-size" [value]="pageSize" (change)="changePageSize($event)">
              <option [value]="5">5</option>
              <option [value]="8">8</option>
              <option [value]="12">12</option>
              <option [value]="20">20</option>
            </select>
          </div>
        </div>

        @if (errorMessage) {
          <div class="alert alert-danger" role="alert">{{ errorMessage }}</div>
        }

        @if (loading) {
          <div class="surface-card loading-state"><div class="spinner-border text-primary" role="status"><span class="visually-hidden">Loading...</span></div><span class="muted">Loading products...</span></div>
        } @else if (products.length === 0) {
          <div class="empty-state p-5 text-center">
            <div class="empty-icon">⌕</div>
            <h2 class="h5 fw-bold mt-3">No products found</h2>
            <p class="muted mb-3">Try changing your filters or reset the catalogue view.</p>
            <button type="button" class="btn btn-outline-primary" (click)="resetFilters()">Reset filters</button>
          </div>
        } @else {
          <div class="row g-3">
            @for (product of products; track product.id) {
              <div class="col-sm-6 col-xl-4">
                <app-product-card [product]="product"></app-product-card>
              </div>
            }
          </div>

          @if (totalPages > 1) {
            <nav class="d-flex flex-wrap justify-content-between align-items-center gap-3 mt-4" aria-label="Product pages">
              <span class="muted small">Page {{ page + 1 }} of {{ totalPages }}</span>
              <div class="d-flex flex-wrap gap-1">
                <button class="btn btn-sm btn-outline-secondary" type="button" [disabled]="page === 0" (click)="goToPage(page - 1)">Previous</button>
                @for (pageNumber of pageNumbers(); track pageNumber) {
                  <button class="btn btn-sm" type="button" [class.btn-primary]="pageNumber === page" [class.btn-outline-secondary]="pageNumber !== page" (click)="goToPage(pageNumber)">{{ pageNumber + 1 }}</button>
                }
                <button class="btn btn-sm btn-outline-secondary" type="button" [disabled]="page >= totalPages - 1" (click)="goToPage(page + 1)">Next</button>
              </div>
            </nav>
          }
        }
      </section>
    </div>
  `,
  styles: [`
    .eyebrow { color: #3157d5; font-size: 11px; font-weight: 800; letter-spacing: .14em; }
    .catalog-total { color: #526078; background: #fff; border: 1px solid #e6eaf0; border-radius: 999px; padding: 9px 14px; font-size: 12px; font-weight: 700; }
    .filter-panel { padding: 20px; position: sticky; top: 94px; }
    .page-size { width: 76px; }
    .loading-state { min-height: 260px; display: flex; align-items: center; justify-content: center; gap: 14px; }
    .empty-icon { color: #3157d5; font-size: 48px; line-height: 1; }
    @media (max-width: 991px) { .filter-panel { position: static; } }
  `]
})
export class ProductListComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly changeDetector = inject(ChangeDetectorRef);
  readonly filterForm = this.formBuilder.nonNullable.group({
    category: [''],
    minPrice: [''],
    maxPrice: [''],
    inStock: [false],
    sort: ['name,asc']
  });

  products: Product[] = [];
  categories: string[] = [];
  loading = false;
  errorMessage = '';
  page = 0;
  pageSize = 5;
  totalPages = 0;
  totalElements = 0;

  constructor(
    private readonly productService: ProductService
  ) {}

  ngOnInit(): void {
    this.loadCategories();
    this.loadProducts();
  }

  get priceRangeInvalid(): boolean {
    const min = this.toNumber(this.filterForm.controls.minPrice.value);
    const max = this.toNumber(this.filterForm.controls.maxPrice.value);
    return min !== null && max !== null && max < min;
  }

  applyFilters(): void {
    if (this.priceRangeInvalid) {
      return;
    }
    this.page = 0;
    this.loadProducts();
  }

  resetFilters(): void {
    this.filterForm.reset({
      category: '',
      minPrice: '',
      maxPrice: '',
      inStock: false,
      sort: 'name,asc'
    });
    this.page = 0;
    this.loadProducts();
  }

  goToPage(page: number): void {
    if (page < 0 || page >= this.totalPages || page === this.page) {
      return;
    }
    this.page = page;
    this.loadProducts();
  }

  changePageSize(event: Event): void {
    const value = Number((event.target as HTMLSelectElement).value);
    this.pageSize = Number.isFinite(value) && value > 0 ? value : 5;
    this.page = 0;
    this.loadProducts();
  }

  pageNumbers(): number[] {
    return Array.from({ length: this.totalPages }, (_, index) => index);
  }

  private loadCategories(): void {
    this.productService.getProducts({ page: 0, size: 100, sort: 'category,asc' }).subscribe({
      next: (response) => {
        this.categories = [...new Set(response.content.map((product) => product.category).filter(Boolean))].sort();
        this.changeDetector.detectChanges();
      }
    });
  }

  private loadProducts(): void {
    const value = this.filterForm.getRawValue();
    this.loading = true;
    this.errorMessage = '';

    this.productService.getProducts({
      page: this.page,
      size: this.pageSize,
      category: value.category || undefined,
      minPrice: this.toNumber(value.minPrice),
      maxPrice: this.toNumber(value.maxPrice),
      inStock: value.inStock,
      sort: value.sort
    }).subscribe({
      next: (response) => {
        this.products = response.content;
        this.page = response.number;
        this.totalPages = response.totalPages;
        this.totalElements = response.totalElements;
        this.loading = false;
        this.changeDetector.detectChanges();
      },
      error: (error: unknown) => {
        this.loading = false;
        this.products = [];
        this.errorMessage = this.readError(error, 'Unable to load products. Check that the Spring Boot backend is running.');
        this.changeDetector.detectChanges();
      }
    });
  }

  private toNumber(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  const parsed = Number(String(value).trim());

  return Number.isFinite(parsed) ? parsed : null;
}

  private readError(error: unknown, fallback: string): string {
    const response = error as { error?: { message?: string }; message?: string };
    return response.error?.message || response.message || fallback;
  }
}
