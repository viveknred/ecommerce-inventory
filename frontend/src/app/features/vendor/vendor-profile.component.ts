import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ProductService } from '../../core/services/product.service';
import { ToastService } from '../../core/services/toast.service';
import { VendorService } from '../../core/services/vendor.service';
import { readHttpError } from '../../core/utils/http-error';

@Component({
  selector: 'app-vendor-profile',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <h1 class="page-heading h3 mb-1">Store profile</h1>
    <p class="muted mb-4">Customers see your business name. New-order emails go to your support email.</p>

    <form class="surface-card p-4 profile-form" [formGroup]="form" (ngSubmit)="save()" novalidate>
      @if (errorMessage()) {
        <div class="alert alert-danger" role="alert">{{ errorMessage() }}</div>
      }

      <div class="d-flex flex-wrap align-items-center gap-3 mb-4">
        <img class="image-preview" [src]="media.resolveMediaUrl(logoUrl())" alt="Vendor logo preview">
        <div>
          <label class="form-label" for="logo">Vendor logo</label>
          <input id="logo" type="file" class="form-control" accept="image/png,image/jpeg" [disabled]="uploading()" (change)="uploadLogo($event)">
          <div class="small muted mt-1">{{ uploading() ? 'Uploading...' : 'PNG or JPEG, up to 2 MB. Save the profile to keep a new logo.' }}</div>
        </div>
      </div>

      <div class="mb-3">
        <label class="form-label" for="business-name">Business name</label>
        <input id="business-name" class="form-control" formControlName="businessName">
        @if (form.controls.businessName.touched && form.controls.businessName.invalid) {
          <div class="error-text mt-1">Business name is required.</div>
        }
      </div>

      <div class="mb-4">
        <label class="form-label" for="support-email">Support email</label>
        <input id="support-email" type="email" class="form-control" formControlName="supportEmail">
        @if (form.controls.supportEmail.touched && form.controls.supportEmail.invalid) {
          <div class="error-text mt-1">Enter a valid email address.</div>
        }
      </div>

      <button class="btn btn-primary" type="submit" [disabled]="saving() || uploading()">{{ saving() ? 'Saving...' : 'Save profile' }}</button>
    </form>
  `,
  styles: [`.profile-form { max-width: 640px; }`]
})
export class VendorProfileComponent implements OnInit {
  readonly media = inject(ProductService);
  private readonly vendor = inject(VendorService);
  private readonly toast = inject(ToastService);

  readonly form = inject(FormBuilder).nonNullable.group({
    businessName: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(255)]],
    supportEmail: ['', [Validators.required, Validators.email]]
  });
  readonly logoUrl = signal<string | null>(null);
  readonly uploading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal('');

  ngOnInit(): void {
    this.vendor.loadProfile().subscribe({
      next: (profile) => {
        this.form.setValue({ businessName: profile.businessName, supportEmail: profile.supportEmail });
        this.logoUrl.set(profile.logoUrl);
      },
      error: (error: unknown) =>
        this.errorMessage.set(readHttpError(error, 'Your profile could not be loaded.'))
    });
  }

  uploadLogo(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }

    this.uploading.set(true);
    this.errorMessage.set('');
    this.vendor.uploadImage(file, 'vendors').subscribe({
      next: (url) => {
        this.logoUrl.set(url);
        this.uploading.set(false);
      },
      error: (error: unknown) => {
        input.value = '';
        this.uploading.set(false);
        this.errorMessage.set(readHttpError(error, 'The logo could not be uploaded.'));
      }
    });
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.errorMessage.set('');
    this.vendor.updateProfile({ ...this.form.getRawValue(), logoUrl: this.logoUrl() }).subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.show('Profile saved.');
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.errorMessage.set(readHttpError(error, 'Your profile could not be saved.'));
      }
    });
  }
}
