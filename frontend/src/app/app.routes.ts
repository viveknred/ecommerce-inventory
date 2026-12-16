import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';

export const routes: Routes = [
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
];
