import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-admin-placeholder',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="surface-card admin-card">
      <span class="eyebrow">ADMINISTRATION</span>
      <h1 class="page-heading h3 mt-2">Admin Dashboard</h1>
      <p class="muted">The Phase 1 assignment requires the admin navigation and route protection. Dashboard management features can be added in a later phase.</p>
      <a routerLink="/products" class="btn btn-outline-primary mt-2">Return to catalogue</a>
    </section>
  `,
  styles: [`
    .admin-card { max-width: 760px; margin: 50px auto; padding: 34px; }
    .eyebrow { color: #3157d5; font-size: 11px; font-weight: 800; letter-spacing: .14em; }
  `]
})
export class AdminPlaceholderComponent {}
