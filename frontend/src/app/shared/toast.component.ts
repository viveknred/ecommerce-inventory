import { Component } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { ToastService } from '../core/services/toast.service';

@Component({
  selector: 'app-toast',
  standalone: true,
  imports: [AsyncPipe],
  template: `
    @if (toast.message$ | async; as message) {
      <div class="toast-message" [class.toast-error]="message.type === 'error'" [class.toast-info]="message.type === 'info'" role="status">
        <span>{{ message.message }}</span>
        <button type="button" class="toast-close" aria-label="Close notification" (click)="toast.dismiss()">×</button>
      </div>
    }
  `,
  styles: [`
    .toast-message { position: fixed; z-index: 1100; right: 24px; bottom: 24px; display: flex; align-items: center; gap: 18px; max-width: min(440px, calc(100vw - 32px)); padding: 14px 16px; border-radius: 12px; background: #166534; color: #fff; box-shadow: 0 12px 32px rgba(15,23,42,.2); font-weight: 600; }
    .toast-error { background: #b42318; }
    .toast-info { background: #1d4ed8; }
    .toast-close { border: 0; background: transparent; color: #fff; font-size: 23px; line-height: 1; }
  `]
})
export class ToastComponent {
  constructor(readonly toast: ToastService) {}
}
