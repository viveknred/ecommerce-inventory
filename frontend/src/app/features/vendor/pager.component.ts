import { Component, input, output } from '@angular/core';
import { SpringPage } from '../../core/models/product.model';

@Component({
  selector: 'app-pager',
  standalone: true,
  template: `
    @let current = page();
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 p-3">
      <span class="muted small">{{ current.totalElements }} in total · page {{ current.number + 1 }} of {{ current.totalPages || 1 }}</span>
      <div class="d-flex gap-2">
        <button type="button" class="btn btn-sm btn-outline-secondary" [disabled]="current.first" (click)="goTo.emit(current.number - 1)">Previous</button>
        <button type="button" class="btn btn-sm btn-outline-secondary" [disabled]="current.last" (click)="goTo.emit(current.number + 1)">Next</button>
      </div>
    </div>
  `
})
export class PagerComponent {
  readonly page = input.required<SpringPage<unknown>>();
  readonly goTo = output<number>();
}
