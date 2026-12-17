import { Component, Input } from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Product } from '../../core/models/product.model';
import { ProductService } from '../../core/services/product.service';

@Component({
  selector: 'app-product-card',
  standalone: true,
  imports: [CurrencyPipe, DecimalPipe, RouterLink],
  template: `
    <article class="catalog-product-card h-100">
      <a class="catalog-product-image" [routerLink]="['/products', product.id]" [attr.aria-label]="'View ' + product.name">
        <img [src]="imageFailed ? '/no-image.svg' : products.resolveMediaUrl(product.imageUrl)" [alt]="product.name" (error)="imageFailed = true">
        @if (product.stock <= 0) {
          <span class="catalog-image-stock-overlay">Out of Stock</span>
        }
      </a>
      <div class="catalog-product-content">
        <div class="catalog-product-badges">
          <span class="catalog-category-badge">{{ product.category || 'Uncategorized' }}</span>
          <span class="catalog-stock-badge" [class.catalog-stock-badge-out]="product.stock <= 0">
            {{ product.stock > 0 ? 'In stock' : 'Out of Stock' }}
          </span>
        </div>
        <a class="catalog-product-title" [routerLink]="['/products', product.id]">{{ product.name }}</a>
        <div class="catalog-product-vendor">Sold by {{ product.vendorName || 'Marketplace seller' }}</div>
        <div class="catalog-product-rating">
          <span class="star-rating">{{ product.ratingAverage > 0 ? '★' : '☆' }}</span>
          <span>{{ product.ratingAverage > 0 ? (product.ratingAverage | number:'1.1-1') : 'No rating' }}</span>
          <span class="catalog-review-count">({{ product.reviewCount || 0 }})</span>
        </div>
        <div class="catalog-product-footer">
          <span class="catalog-product-price">{{ product.price | currency:'INR':'symbol':'1.0-2' }}</span>
          <a class="catalog-view-details" [routerLink]="['/products', product.id]">View details <span aria-hidden="true">→</span></a>
        </div>
      </div>
    </article>
  `,
  styles: [`
    :host { display: block; height: 100%; min-width: 0; }
    .catalog-product-card {
      display: flex;
      flex-direction: column;
      height: 100%;
      min-width: 0;
      overflow: hidden;
      color: inherit;
      background: var(--surface, #191b1d);
      border: 1px solid var(--line, #30343a);
      border-radius: 16px;
      transition: transform .18s ease, box-shadow .18s ease;
    }
    .catalog-product-card:hover {
      transform: translateY(-3px);
      box-shadow: 0 14px 30px rgba(0, 0, 0, .16);
    }
    .catalog-product-image {
      position: relative;
      display: block;
      flex: 0 0 190px;
      width: 100%;
      height: 190px;
      min-height: 190px;
      max-height: 190px;
      box-sizing: border-box;
      overflow: hidden;
      padding: 16px;
      background: var(--image-surface, #f2f4f7);
    }
    .catalog-product-image img {
      display: block;
      width: 100%;
      height: 100%;
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
    }
    .catalog-image-stock-overlay {
      position: absolute;
      left: 12px;
      bottom: 12px;
      z-index: 1;
      padding: 5px 9px;
      border-radius: 7px;
      background: rgba(31, 41, 55, .9);
      color: #fff;
      font-size: 11px;
      font-weight: 700;
    }
    .catalog-product-content {
      display: flex;
      flex: 1 1 auto;
      flex-direction: column;
      min-width: 0;
      padding: 16px;
    }
    .catalog-product-badges {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      min-height: 27px;
      margin-bottom: 10px;
    }
    .catalog-category-badge {
      display: inline-flex;
      align-items: center;
      max-width: 68%;
      overflow: hidden;
      padding: 5px 9px;
      border-radius: 7px;
      background: #eaf0ff;
      color: #2448a5;
      font-size: 10px;
      font-weight: 800;
      line-height: 1.2;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .catalog-stock-badge {
      display: inline-flex;
      align-items: center;
      padding: 5px 9px;
      border-radius: 999px;
      background: #e8f7ed;
      color: #16743a;
      font-size: 10px;
      font-weight: 800;
      line-height: 1.2;
      white-space: nowrap;
    }
    .catalog-stock-badge-out {
      background: #fdebea;
      color: #b42318;
    }
    .catalog-product-title {
      display: block;
      min-height: 40px;
      color: inherit;
      font-size: 15px;
      font-weight: 750;
      line-height: 1.35;
      text-decoration: none;
      overflow-wrap: anywhere;
    }
    .catalog-product-title:hover { color: var(--accent, #6f9cff); }
    .catalog-product-vendor {
      margin-top: 7px;
      color: var(--muted, #98a2b3);
      font-size: 11px;
    }
    .catalog-product-rating {
      display: flex;
      align-items: center;
      gap: 5px;
      margin-top: 9px;
      color: inherit;
      font-size: 11px;
    }
    .catalog-review-count { color: var(--muted, #98a2b3); }
    .catalog-product-footer {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 10px;
      margin-top: auto;
      padding-top: 16px;
    }
    .catalog-product-price {
      color: var(--price-color, #9ebcff);
      font-size: 19px;
      font-weight: 850;
      white-space: nowrap;
    }
    .catalog-view-details {
      color: var(--accent, #6f9cff);
      font-size: 11px;
      font-weight: 800;
      white-space: nowrap;
      text-decoration: none;
    }
    @media (max-width: 575px) {
      .catalog-product-image { flex-basis: 170px; height: 170px; min-height: 170px; max-height: 170px; }
      .catalog-product-content { padding: 13px; }
      .catalog-product-price { font-size: 17px; }
    }
  `]
})
export class ProductCardComponent {
  @Input({ required: true }) product!: Product;
  imageFailed = false;

  constructor(readonly products: ProductService) {}
}
