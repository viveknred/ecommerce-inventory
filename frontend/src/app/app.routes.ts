import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { StorefrontLayoutComponent } from './shared/storefront-layout.component';

export const routes: Routes = [
  {
    path: 'vendor',
    loadComponent: () =>
      import('./features/vendor/vendor-layout.component').then(module => module.VendorLayoutComponent),
    canActivate: [authGuard, roleGuard],
    data: { roles: ['VENDOR'] },
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/vendor/vendor-dashboard.component').then(module => module.VendorDashboardComponent),
        title: 'Dashboard | Vendor Portal'
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./features/vendor/vendor-profile.component').then(module => module.VendorProfileComponent),
        title: 'Store profile | Vendor Portal'
      },
      {
        path: 'products',
        loadComponent: () =>
          import('./features/vendor/vendor-products.component').then(module => module.VendorProductsComponent),
        title: 'Products | Vendor Portal'
      },
      {
        path: 'products/new',
        loadComponent: () =>
          import('./features/vendor/vendor-product-form.component').then(module => module.VendorProductFormComponent),
        title: 'New product | Vendor Portal'
      },
      {
        path: 'products/:id/edit',
        loadComponent: () =>
          import('./features/vendor/vendor-product-form.component').then(module => module.VendorProductFormComponent),
        title: 'Edit product | Vendor Portal'
      },
      {
        path: 'orders',
        loadComponent: () =>
          import('./features/vendor/vendor-orders.component').then(module => module.VendorOrdersComponent),
        title: 'Orders | Vendor Portal'
      },
      {
        path: 'webhooks',
        loadComponent: () =>
          import('./features/vendor/vendor-webhooks.component').then(module => module.VendorWebhooksComponent),
        title: 'Webhooks | Vendor Portal'
      },
      { path: '**', redirectTo: 'dashboard' }
    ]
  },
  {
    path: '',
    component: StorefrontLayoutComponent,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'products' },
      {
        path: 'login',
        loadComponent: () =>
          import('./features/auth/login.component').then(module => module.LoginComponent),
        title: 'Login | Ecommerce Inventory'
      },
      {
        path: 'register',
        loadComponent: () =>
          import('./features/auth/register.component').then(module => module.RegisterComponent),
        title: 'Register | Ecommerce Inventory'
      },
      {
        path: 'products',
        loadComponent: () =>
          import('./features/products/product-list.component').then(module => module.ProductListComponent),
        title: 'Products | Ecommerce Inventory'
      },
      {
        path: 'products/:id',
        loadComponent: () =>
          import('./features/products/product-detail.component').then(module => module.ProductDetailComponent),
        title: 'Product details | Ecommerce Inventory'
      },
      {
        path: 'my-orders',
        loadComponent: () =>
          import('./features/placeholders/orders-placeholder.component').then(module => module.OrdersPlaceholderComponent),
        canActivate: [authGuard],
        title: 'My Orders | Ecommerce Inventory'
      },
      {
        path: 'admin',
        loadComponent: () =>
          import('./features/placeholders/admin-placeholder.component').then(module => module.AdminPlaceholderComponent),
        canActivate: [authGuard, roleGuard],
        data: { roles: ['ADMIN'] },
        title: 'Admin Dashboard | Ecommerce Inventory'
      },
      { path: '**', redirectTo: 'products' }
    ]
  }
];
