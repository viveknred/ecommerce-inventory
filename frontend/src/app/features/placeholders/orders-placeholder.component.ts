import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-orders-placeholder',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="surface-card placeholder-card text-center">
      <div class="placeholder-icon">▤</div>
      <span class="eyebrow">COMING IN PHASE 2</span>
      <h1 class="page-heading h3 mt-2">My Orders</h1>
      <p class="muted mx-auto">Order history and fulfilment tracking will be added in the next frontend phase.</p>
      <a routerLink="/products" class="btn btn-primary mt-2">Continue shopping</a>
    </section>
  `,
  styles: [`
    .placeholder-card { max-width: 620px; margin: 70px auto; padding: 48px 28px; }
    .placeholder-icon { display: grid; place-items: center; width: 58px; height: 58px; margin: 0 auto 18px; border-radius: 17px; background: #edf2ff; color: #3157d5; font-size: 28px; }
    .eyebrow { color: #3157d5; font-size: 11px; font-weight: 800; letter-spacing: .14em; }
  `]
})
export class OrdersPlaceholderComponent {}
