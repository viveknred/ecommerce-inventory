import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ProductService } from '../../core/services/product.service';
import { ToastService } from '../../core/services/toast.service';
import { VendorService } from '../../core/services/vendor.service';
import { readHttpError } from '../../core/utils/http-error';

@Component({
  selector: 'app-vendor-product-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <a routerLink="/vendor/products" class="small fw-semibold">← Back to products</a>
    <h1 class="page-heading h3 mt-2 mb-4">{{ productId ? 'Edit product' : 'Add product' }}</h1>

    @if (errorMessage()) {
      <div class="alert alert-danger form-width" role="alert">{{ errorMessage() }}</div>
    }

    @if (ready()) {
      <form class="surface-card p-4 form-width" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <div class="d-flex flex-wrap align-items-center gap-3 mb-4">
          <img class="image-preview" [src]="media.resolveMediaUrl(imageUrl())" alt="Product image preview">
          <div>
            <label class="form-label" for="image">Product image</label>
            <input #image id="image" type="file" class="form-control" accept="image/png,image/jpeg" [disabled]="uploading()" (change)="uploadImage(image)">
            <div class="small muted mt-1">{{ uploading() ? 'Uploading...' : 'PNG or JPEG, up to 2 MB.' }}</div>
            @if (imageUrl()) {
              <button type="button" class="btn btn-link btn-sm p-0" (click)="imageUrl.set(''); image.value = ''">Remove image</button>
            }
          </div>
        </div>

        <div class="mb-3">
          <label class="form-label" for="name">Name</label>
          <input id="name" class="form-control" formControlName="name">
          @if (form.controls.name.touched && form.controls.name.invalid) {
            <div class="error-text mt-1">Name is required (at most 255 characters).</div>
          }
        </div>

        <div class="mb-3">
          <label class="form-label" for="category">Category</label>
          <input id="category" class="form-control" formControlName="category">
          @if (form.controls.category.touched && form.controls.category.invalid) {
            <div class="error-text mt-1">Category is required (at most 255 characters).</div>
          }
        </div>

        <div class="mb-3">
          <label class="form-label" for="description">Description</label>
          <textarea id="description" rows="4" class="form-control" formControlName="description"></textarea>
          @if (form.controls.description.invalid) {
            <div class="error-text mt-1">Use at most 5000 characters.</div>
          }
        </div>

        <div class="row g-3 mb-4">
          <div class="col-sm-6">
            <label class="form-label" for="price">Price (₹)</label>
            <input id="price" type="number" min="0.01" step="0.01" class="form-control" formControlName="price">
            @if (form.controls.price.touched && form.controls.price.invalid) {
              <div class="error-text mt-1">Price must be greater than 0, with at most 2 decimals.</div>
            }
          </div>
          <div class="col-sm-6">
            <label class="form-label" for="stock">Stock</label>
            <div class="input-group">
              <button type="button" class="btn btn-outline-secondary" aria-label="Decrease stock" (click)="adjustStock(-1)">−</button>
              <input id="stock" type="number" min="0" step="1" class="form-control text-center" formControlName="stock">
              <button type="button" class="btn btn-outline-secondary" aria-label="Increase stock" (click)="adjustStock(1)">+</button>
            </div>
            @if (form.controls.stock.touched && form.controls.stock.invalid) {
              <div class="error-text mt-1">Stock must be a whole number of 0 or more.</div>
            }
          </div>
        </div>

        <button class="btn btn-primary" type="submit" [disabled]="saving() || uploading()">{{ saving() ? 'Saving...' : 'Save product' }}</button>
      </form>
    }
  `,
  styles: [`.form-width { max-width: 720px; }`]
})
export class VendorProductFormComponent implements OnInit {
  readonly media = inject(ProductService);
  private readonly vendor = inject(VendorService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly productId = Number(inject(ActivatedRoute).snapshot.paramMap.get('id')) || null;
  readonly form = inject(FormBuilder).group({
    name: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(255)]],
    category: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(255)]],
    description: ['', Validators.maxLength(5000)],
    price: [null as number | null, [Validators.required, Validators.min(0.01), Validators.pattern(/^\d+(\.\d{1,2})?$/)]],
    stock: [0 as number | null, [Validators.required, Validators.min(0), Validators.pattern(/^\d+$/)]]
  });

  readonly imageUrl = signal('');
  readonly ready = signal(!this.productId);
  readonly uploading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal('');

  ngOnInit(): void {
    if (!this.productId) {
      return;
    }
    this.vendor.getProduct(this.productId).subscribe({
      next: (product) => {
        this.form.setValue({
          name: product.name,
          category: product.category,
          description: product.description ?? '',
          price: product.price,
          stock: product.stock
        });
        this.imageUrl.set(product.imageUrl ?? '');
        this.ready.set(true);
      },
      error: (error: unknown) =>
        this.errorMessage.set(readHttpError(error, 'This product could not be loaded.'))
    });
  }

  adjustStock(change: number): void {
    const control = this.form.controls.stock;
    control.setValue(Math.max(0, Math.trunc(control.value ?? 0) + change));
  }

  uploadImage(input: HTMLInputElement): void {
    const file = input.files?.[0];
    if (!file) {
      return;
    }

    this.uploading.set(true);
    this.errorMessage.set('');
    this.vendor.uploadImage(file, 'products').subscribe({
      next: (url) => {
        this.imageUrl.set(url);
        this.uploading.set(false);
      },
      error: (error: unknown) => {
        input.value = '';
        this.uploading.set(false);
        this.errorMessage.set(readHttpError(error, 'The image could not be uploaded.'));
      }
    });
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const request = {
      name: value.name!.trim(),
      category: value.category!.trim(),
      description: value.description!.trim(),
      price: value.price!,
      stock: value.stock!,
      imageUrl: this.imageUrl()
    };

    this.saving.set(true);
    this.errorMessage.set('');
    const save$ = this.productId
      ? this.vendor.updateProduct(this.productId, request)
      : this.vendor.createProduct(request);

    save$.subscribe({
      next: (product) => {
        this.toast.show(`${product.name} was saved.`);
        void this.router.navigate(['/vendor/products']);
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.errorMessage.set(readHttpError(error, 'The product could not be saved.'));
      }
    });
  }
}
