import { Injectable, inject, signal } from '@angular/core';
import { Client } from '@stomp/stompjs';
import { environment } from '../../../environments/environment';
import { NewOrderNotification } from '../models/vendor.model';
import { AuthService } from './auth.service';

/**
 * Live new-order alerts over STOMP. The server resolves /user/queue/... from
 * the JWT, so a vendor only ever receives its own orders.
 */
@Injectable({ providedIn: 'root' })
export class VendorNotificationService {
  private readonly auth = inject(AuthService);
  private client: Client | null = null;

  readonly latestOrder = signal<NewOrderNotification | null>(null);
  readonly connected = signal(false);

  connect(): void {
    if (this.client) {
      return;
    }

    const client = new Client({
      brokerURL: environment.wsUrl,
      reconnectDelay: 5000,
      beforeConnect: (current) => {
        current.connectHeaders = { Authorization: `Bearer ${this.auth.getToken() ?? ''}` };
      },
      onConnect: () => {
        this.connected.set(true);
        client.subscribe('/user/queue/vendor-orders', (message) =>
          this.latestOrder.set(JSON.parse(message.body) as NewOrderNotification)
        );
      },
      onWebSocketClose: () => this.connected.set(false)
    });

    this.client = client;
    client.activate();
  }

  disconnect(): void {
    void this.client?.deactivate();
    this.client = null;
    this.connected.set(false);
    this.latestOrder.set(null);
  }

  dismiss(): void {
    this.latestOrder.set(null);
  }
}
