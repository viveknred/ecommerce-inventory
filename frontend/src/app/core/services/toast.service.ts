import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: number;
  message: string;
  type: ToastType;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly subject = new BehaviorSubject<ToastMessage | null>(null);
  readonly message$ = this.subject.asObservable();
  private nextId = 1;

  show(message: string, type: ToastType = 'success'): void {
    const id = this.nextId++;
    this.subject.next({ id, message, type });
    window.setTimeout(() => {
      if (this.subject.value?.id === id) {
        this.subject.next(null);
      }
    }, 3500);
  }

  dismiss(): void {
    this.subject.next(null);
  }
}
