import { Component, ElementRef, signal, viewChild } from '@angular/core';

export interface ConfirmRequest {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel?: () => void;
}

/** Modal confirmation built on the native dialog element. */
@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  template: `
    <dialog #dialog class="confirm-dialog" aria-labelledby="confirm-title" (cancel)="answer(false)">
      @if (request(); as current) {
        <h2 id="confirm-title" class="h5 fw-bold">{{ current.title }}</h2>
        <p class="muted">{{ current.message }}</p>
        <div class="d-flex justify-content-end gap-2 mt-4">
          <button type="button" class="btn btn-light" (click)="answer(false)">Keep it</button>
          <button type="button" class="btn btn-danger" (click)="answer(true)">{{ current.confirmLabel }}</button>
        </div>
      }
    </dialog>
  `,
  styles: [`
    .confirm-dialog { width: min(440px, calc(100vw - 32px)); padding: 24px; border: 0; border-radius: 16px; box-shadow: 0 24px 60px rgba(15, 23, 42, .25); }
    .confirm-dialog::backdrop { background: rgba(15, 23, 42, .45); }
  `]
})
export class ConfirmDialogComponent {
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  readonly request = signal<ConfirmRequest | null>(null);

  open(request: ConfirmRequest): void {
    this.request.set(request);
    this.dialog().nativeElement.showModal();
  }

  answer(confirmed: boolean): void {
    const current = this.request();
    this.dialog().nativeElement.close();
    if (confirmed) {
      current?.onConfirm();
    } else {
      current?.onCancel?.();
    }
  }
}
