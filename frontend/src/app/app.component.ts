import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavbarComponent } from './shared/navbar.component';
import { ToastComponent } from './shared/toast.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NavbarComponent, ToastComponent],
  template: `
    <app-navbar></app-navbar>
    <main class="container app-main">
      <router-outlet></router-outlet>
    </main>
    <footer class="app-footer">
      <div class="container d-flex flex-wrap justify-content-between gap-2">
        <span>Ecommerce Inventory</span>
        <span>Angular frontend · Spring Boot API</span>
      </div>
    </footer>
    <app-toast></app-toast>
  `,
  styles: [`
    .app-main { min-height: calc(100vh - 145px); padding-top: 34px; padding-bottom: 52px; }
    .app-footer { border-top: 1px solid #e6eaf0; background: #fff; color: #8792a5; padding: 18px 0; font-size: 12px; }
  `]
})
export class AppComponent {}
