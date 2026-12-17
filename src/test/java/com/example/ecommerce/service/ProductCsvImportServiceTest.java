package com.example.ecommerce.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

import java.nio.charset.StandardCharsets;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.mock.web.MockMultipartFile;

import com.example.ecommerce.dto.CsvImportReport;
import com.example.ecommerce.dto.CsvImportReport.RowError;
import com.example.ecommerce.exception.InvalidFileException;

import jakarta.validation.Validation;

class ProductCsvImportServiceTest {

    private static final String HEADER = "name,description,category,price,stockQuantity\n";

    private final ProductService productService = mock(ProductService.class);
    private final ProductCsvImportService service = new ProductCsvImportService(
            productService,
            Validation.buildDefaultValidatorFactory().getValidator()
    );

    @Test
    void savesValidRowsAndReportsInvalidOnesWithTheirLineNumber() {
        CsvImportReport report = upload("products.csv", HEADER
                + "Lamp,Desk lamp,Home,499.00,10\n"
                + "Mug,\"Large,\nblue\",Kitchen,199,5\n"
                + "\n"
                + "Broken,Negative price,Home,-10,5\n"
                + ",No name,Home,10,5\n"
                + "Chair,Negative stock,Home,10,-1\n"
                + "Desk,Not numeric,Home,abc,1.5\n"
                + "Rug,Too,many,Home,10,5\n");

        assertThat(report.totalRows()).isEqualTo(7);
        assertThat(report.successCount()).isEqualTo(2);
        assertThat(report.failedCount()).isEqualTo(5);
        assertThat(report.errors()).extracting(RowError::rowNumber).containsExactly(6L, 7L, 8L, 9L, 10L);
        assertThat(report.errors().get(0).message()).isEqualTo("price must be greater than 0");
        assertThat(report.errors().get(1).message()).contains("name must not be blank");
        assertThat(report.errors().get(2).message()).contains("stockQuantity must be greater than or equal to 0");
        assertThat(report.errors().get(3).message())
                .isEqualTo("price 'abc' is not a number; stockQuantity '1.5' is not a whole number");
        assertThat(report.errors().get(4).message()).contains("Expected 5 columns but found 6");
        verify(productService, times(2)).create(any());
    }

    @Test
    void acceptsExcelByteOrderMarkAndWindowsLineEndings() {
        CsvImportReport report = upload("p.CSV",
                "\uFEFF" + (HEADER + "Lamp,x,Home,1,1\nBad,x,Home,0,1\n").replace("\n", "\r\n"));

        assertThat(report.successCount()).isEqualTo(1);
        assertThat(report.errors()).extracting(RowError::rowNumber).containsExactly(3L);
    }

    @ParameterizedTest
    @ValueSource(strings = {"products.xlsx", "products.txt", "products.exe", "products.pdf", "products"})
    void rejectsOtherFileTypes(String fileName) {
        assertRejected(fileName, HEADER + "Lamp,x,Home,1,1\n", "Only .csv");
    }

    @Test
    void rejectsEmptyFilesMissingHeadersAndBinaryContent() {
        assertRejected("p.csv", "", "empty");
        assertRejected("p.csv", "name,price\nLamp,1\n", "description, category, stockQuantity");
        assertRejected("p.csv", HEADER, "no product rows");
        assertRejected("p.csv", HEADER + "\"never closed,x,Home,1,1\n", "not a valid CSV");

        assertThatThrownBy(() -> service.importProducts(
                new MockMultipartFile("file", "p.csv", "text/csv", new byte[]{'P', 'K', 3, 4, (byte) 0xFF})))
                .isInstanceOf(InvalidFileException.class);
    }

    private void assertRejected(String fileName, String content, String message) {
        assertThatThrownBy(() -> upload(fileName, content))
                .isInstanceOf(InvalidFileException.class)
                .hasMessageContaining(message);
        verifyNoInteractions(productService);
    }

    private CsvImportReport upload(String fileName, String content) {
        return service.importProducts(new MockMultipartFile(
                "file", fileName, "text/csv", content.getBytes(StandardCharsets.UTF_8)));
    }
}
