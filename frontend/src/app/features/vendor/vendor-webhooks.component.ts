import { Component, OnInit, inject, signal, viewChild } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { WEBHOOK_EVENTS, Webhook, WebhookEvent } from '../../core/models/vendor.model';
import { ToastService } from '../../core/services/toast.service';
import { VendorService } from '../../core/services/vendor.service';
import { readHttpError } from '../../core/utils/http-error';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';

function httpUrl(control: AbstractControl<string>): ValidationErrors | null {
  const url = URL.parse(control.value.trim());
  return url && /^https?:$/.test(url.protocol) ? null : { httpUrl: true };
}

function atLeastOne(control: AbstractControl): ValidationErrors | null {
  return Object.values(control.value as Record<string, boolean>).some(Boolean) ? null : { required: true };
}

@Component({
  selector: 'app-vendor-webhooks',
  standalone: true,
  imports: [ConfirmDialogComponent, ReactiveFormsModule],
  template: `
    <h1 class="page-heading h3 mb-1">Webhooks</h1>
    <p class="muted mb-4">We POST a JSON payload to your endpoint, signed in the <code>X-Signature-256</code> header with your secret key.</p>

    <form class="surface-card p-4 mb-4" [formGroup]="form" (ngSubmit)="register()" novalidate>
      @if (errorMessage()) {
        <div class="alert alert-danger" role="alert">{{ errorMessage() }}</div>
      }

      <div class="mb-3">
        <label class="form-label" for="target-url">Target endpoint URL</label>
        <input id="target-url" type="url" class="form-control" formControlName="targetUrl" placeholder="https://example.com/webhooks">
        @if (form.controls.targetUrl.touched && form.controls.targetUrl.invalid) {
          <div class="error-text mt-1">Enter a valid URL starting with http:// or https://.</div>
        }
      </div>

      <fieldset class="mb-3" formGroupName="events">
        <legend class="form-label">Events</legend>
        <div class="d-flex flex-wrap gap-4">
          @for (event of events; track event) {
            <div class="form-check">
              <input class="form-check-input" type="checkbox" [id]="event" [formControlName]="event">
              <label class="form-check-label" [for]="event">{{ event }}</label>
            </div>
          }
        </div>
        @if (form.controls.events.touched && form.controls.events.invalid) {
          <div class="error-text mt-1">Select at least one event.</div>
        }
      </fieldset>

      <button class="btn btn-primary" type="submit" [disabled]="saving()">{{ saving() ? 'Registering...' : 'Register webhook' }}</button>
    </form>

    <div class="surface-card overflow-hidden">
      @if (webhooks().length === 0) {
        <p class="muted text-center p-4 mb-0">{{ loaded() ? 'No webhooks registered yet.' : 'Loading...' }}</p>
      } @else {
        <div class="table-responsive">
          <table class="table data-table">
            <thead><tr><th>URL</th><th>Events</th><th>Active</th><th>HMAC secret key</th><th></th></tr></thead>
            <tbody>
              @for (webhook of webhooks(); track webhook.id) {
                <tr>
                  <td class="webhook-url">{{ webhook.targetUrl }}</td>
                  <td>
                    <div class="d-flex flex-wrap gap-1">
                      @for (event of webhook.events; track event) {
                        <span class="status-badge">{{ event }}</span>
                      }
                    </div>
                  </td>
                  <td>
                    <div class="form-check form-switch mb-0">
                      <input #toggle class="form-check-input" type="checkbox" role="switch" [checked]="webhook.active" [attr.aria-label]="'Active: ' + webhook.targetUrl" (change)="setActive(webhook, toggle)">
                    </div>
                  </td>
                  <td class="text-nowrap">
                    <code class="me-2">••••••••{{ webhook.secret.slice(-4) }}</code>
                    <button type="button" class="btn btn-sm btn-outline-secondary" (click)="copySecret(webhook)">Copy</button>
                  </td>
                  <td><button type="button" class="btn btn-sm btn-outline-danger" (click)="confirmDelete(webhook)">Delete</button></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>

    <app-confirm-dialog></app-confirm-dialog>
  `,
  styles: [`
    .webhook-url { min-width: 200px; overflow-wrap: anywhere; }
    legend { float: none; }
  `]
})
export class VendorWebhooksComponent implements OnInit {
  private readonly vendor = inject(VendorService);
  private readonly toast = inject(ToastService);
  private readonly confirmDialog = viewChild.required(ConfirmDialogComponent);
  private readonly formBuilder = inject(FormBuilder).nonNullable;

  readonly events = WEBHOOK_EVENTS;
  readonly form = this.formBuilder.group({
    targetUrl: ['', [Validators.required, httpUrl]],
    events: this.formBuilder.group(
      { ORDER_PLACED: [true], STOCK_LOW: [false], ORDER_CANCELLED: [false] },
      { validators: atLeastOne }
    )
  });
  readonly webhooks = signal<Webhook[]>([]);
  readonly loaded = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal('');

  ngOnInit(): void {
    this.vendor.getWebhooks().subscribe({
      next: (webhooks) => {
        this.webhooks.set(webhooks);
        this.loaded.set(true);
      },
      error: (error: unknown) => {
        this.loaded.set(true);
        this.errorMessage.set(readHttpError(error, 'Your webhooks could not be loaded.'));
      }
    });
  }

  register(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { targetUrl, events } = this.form.getRawValue();
    const selected = this.events.filter((event: WebhookEvent) => events[event]);

    this.saving.set(true);
    this.errorMessage.set('');
    this.vendor.createWebhook(targetUrl.trim(), selected).subscribe({
      next: (webhook) => {
        this.saving.set(false);
        this.webhooks.update((webhooks) => [webhook, ...webhooks]);
        this.form.reset();
        this.toast.show('Webhook registered.');
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.errorMessage.set(readHttpError(error, 'The webhook could not be registered.'));
      }
    });
  }

  setActive(webhook: Webhook, toggle: HTMLInputElement): void {
    this.vendor.setWebhookActive(webhook.id, toggle.checked).subscribe({
      next: (updated) =>
        this.webhooks.update((webhooks) => webhooks.map((row) => (row.id === updated.id ? updated : row))),
      error: (error: unknown) => {
        toggle.checked = webhook.active;
        this.toast.show(readHttpError(error, 'The webhook could not be updated.'), 'error');
      }
    });
  }

  copySecret(webhook: Webhook): void {
    navigator.clipboard.writeText(webhook.secret).then(
      () => this.toast.show('Secret key copied.'),
      () => this.toast.show('The browser blocked access to the clipboard.', 'error')
    );
  }

  confirmDelete(webhook: Webhook): void {
    this.confirmDialog().open({
      title: 'Delete this webhook?',
      message: `${webhook.targetUrl} will stop receiving events. Its secret key is lost.`,
      confirmLabel: 'Delete webhook',
      onConfirm: () =>
        this.vendor.deleteWebhook(webhook.id).subscribe({
          next: () => {
            this.webhooks.update((webhooks) => webhooks.filter((row) => row.id !== webhook.id));
            this.toast.show('Webhook deleted.');
          },
          error: (error: unknown) =>
            this.toast.show(readHttpError(error, 'The webhook could not be deleted.'), 'error')
        })
    });
  }
}
