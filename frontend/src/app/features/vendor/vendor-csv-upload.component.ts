import { Component, inject, output, signal } from '@angular/core';
import { CsvImportReport } from '../../core/models/vendor.model';
import { VendorService } from '../../core/services/vendor.service';
import { readHttpError } from '../../core/utils/http-error';

const SAMPLE_CSV = [
  'name,description,category,price,stockQuantity',
  'Desk Lamp,"Adjustable LED lamp, warm light",Home,1499.00,25',
  'Wireless Mouse,Silent click 2.4 GHz mouse,Accessories,799.50,40',
  ''
].join('\r\n');

@Component({
  selector: 'app-vendor-csv-upload',
  standalone: true,
  template: `
    <section class="surface-card p-4 mb-4">
      <div class="d-flex flex-wrap justify-content-between align-items-start gap-3">
        <div>
          <h2 class="h6 fw-bold mb-1">Bulk CSV upload</h2>
          <p class="muted small mb-0">Columns: name, description, category, price, stockQuantity. Rows with errors are skipped.</p>
        </div>
        <button type="button" class="btn btn-sm btn-outline-secondary" (click)="downloadSample()">Download Sample CSV</button>
      </div>

      <div class="d-flex flex-wrap gap-2 mt-3">
        <input #fileInput type="file" class="form-control csv-input" accept=".csv" aria-label="CSV file" (change)="select(fileInput.files)">
        <button type="button" class="btn btn-primary" [disabled]="!file() || uploading()" (click)="upload(fileInput)">{{ uploading() ? 'Importing...' : 'Import products' }}</button>
      </div>

      @if (errorMessage()) {
        <div class="alert alert-danger mt-3 mb-0" role="alert">{{ errorMessage() }}</div>
      }

      @if (report(); as result) {
        <div class="alert mt-3 mb-0" [class.alert-success]="result.failedCount === 0" [class.alert-warning]="result.failedCount > 0" role="status">
          <strong>{{ result.successCount }} succeeded, {{ result.failedCount }} failed</strong> out of {{ result.totalRows }} rows.
        </div>
        @if (result.errors.length > 0) {
          <div class="table-responsive mt-3">
            <table class="table data-table">
              <thead><tr><th>Line in file</th><th>Product name</th><th>Reason</th></tr></thead>
              <tbody>
                @for (error of result.errors; track error.rowNumber) {
                  <tr class="table-danger">
                    <td>{{ error.rowNumber }}</td>
                    <td>{{ error.productName || '(blank)' }}</td>
                    <td>{{ error.message }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      }
    </section>
  `,
  styles: [`.csv-input { flex: 1 1 260px; max-width: 420px; }`]
})
export class VendorCsvUploadComponent {
  private readonly vendor = inject(VendorService);

  readonly imported = output<void>();
  readonly file = signal<File | null>(null);
  readonly uploading = signal(false);
  readonly errorMessage = signal('');
  readonly report = signal<CsvImportReport | null>(null);

  select(files: FileList | null): void {
    this.file.set(files?.[0] ?? null);
    this.errorMessage.set('');
    this.report.set(null);
  }

  upload(input: HTMLInputElement): void {
    const file = this.file();
    if (!file) {
      return;
    }

    this.uploading.set(true);
    this.errorMessage.set('');
    this.vendor.uploadCsv(file).subscribe({
      next: (report) => {
        this.report.set(report);
        this.finish(input);
        if (report.successCount > 0) {
          this.imported.emit();
        }
      },
      error: (error: unknown) => {
        this.errorMessage.set(readHttpError(error, 'The file could not be imported.'));
        this.finish(input);
      }
    });
  }

  downloadSample(): void {
    const url = URL.createObjectURL(new Blob([SAMPLE_CSV], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'products-sample.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  /** Clears the input so the same file can be picked again after fixing it. */
  private finish(input: HTMLInputElement): void {
    this.uploading.set(false);
    this.file.set(null);
    input.value = '';
  }
}
