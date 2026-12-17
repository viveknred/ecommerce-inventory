package com.example.ecommerce.dto;

import java.util.List;

public record CsvImportReport(
        int totalRows,
        int successCount,
        int failedCount,
        List<RowError> errors) {

    /**
     * @param rowNumber   line number in the uploaded file; the header is line 1
     * @param productName name as written in the row, possibly blank
     */
    public record RowError(long rowNumber, String productName, String message) {
    }
}
