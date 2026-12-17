package com.example.ecommerce.service;

import java.io.IOException;
import java.io.StringReader;
import java.io.UncheckedIOException;
import java.math.BigDecimal;
import java.nio.ByteBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVParser;
import org.apache.commons.csv.CSVRecord;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.example.ecommerce.dto.CsvImportReport;
import com.example.ecommerce.dto.CsvImportReport.RowError;
import com.example.ecommerce.dto.ProductRequest;
import com.example.ecommerce.exception.InvalidFileException;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;

/**
 * Bulk product import for the signed-in vendor.
 *
 * <p>Problems with the file itself reject the upload before anything is saved.
 * Problems with a row skip only that row. Each valid row goes through
 * {@link ProductService#create} in its own transaction, so it gets the same
 * ownership, caching, indexing and audit treatment as a product typed by hand.
 */
@Service
public class ProductCsvImportService {

    static final List<String> COLUMNS =
            List.of("name", "description", "category", "price", "stockQuantity");

    private static final Logger LOGGER = LoggerFactory.getLogger(ProductCsvImportService.class);

    private static final CSVFormat FORMAT = CSVFormat.DEFAULT.builder()
            .setHeader()
            .setSkipHeaderRecord(true)
            .setIgnoreHeaderCase(true)
            .setIgnoreEmptyLines(true)
            .setTrim(true)
            .get();

    private final ProductService productService;
    private final Validator validator;

    public ProductCsvImportService(ProductService productService, Validator validator) {
        this.productService = productService;
        this.validator = validator;
    }

    public CsvImportReport importProducts(MultipartFile file) {

        String text = readText(file);
        ParsedCsv csv = parse(text);

        List<RowError> errors = new ArrayList<>();
        int successCount = 0;

        for (CSVRecord row : csv.rows()) {
            String name = row.isSet("name") ? row.get("name") : "";
            try {
                productService.create(toRequest(row, csv.columnCount()));
                successCount++;
            } catch (InvalidRowException ex) {
                errors.add(new RowError(lineNumber(text, row), name, ex.getMessage()));
            } catch (RuntimeException ex) {
                LOGGER.error("CSV row could not be saved", ex);
                errors.add(new RowError(
                        lineNumber(text, row), name, "The product could not be saved"));
            }
        }

        return new CsvImportReport(csv.rows().size(), successCount, errors.size(), errors);
    }

    private String readText(MultipartFile file) {

        String fileName = file.getOriginalFilename() == null ? "" : file.getOriginalFilename();

        if (!fileName.toLowerCase(Locale.ROOT).endsWith(".csv")) {
            throw new InvalidFileException("Only .csv files are accepted");
        }

        if (file.isEmpty()) {
            throw new InvalidFileException("The CSV file is empty");
        }

        try {
            String text = StandardCharsets.UTF_8
                    .newDecoder()
                    .decode(ByteBuffer.wrap(file.getBytes()))
                    .toString();

            // Excel writes a byte order mark; it would become part of "name".
            if (text.startsWith("\uFEFF")) {
                text = text.substring(1);
            }

            return text.replace("\r\n", "\n").replace('\r', '\n');
        } catch (CharacterCodingException ex) {
            throw new InvalidFileException(
                    "The file is not a UTF-8 text file. Export it as 'CSV UTF-8' and try again.");
        } catch (IOException ex) {
            throw new InvalidFileException("The uploaded file could not be read");
        }
    }

    private ParsedCsv parse(String text) {

        try (CSVParser parser = CSVParser.parse(new StringReader(text), FORMAT)) {

            List<String> present = parser.getHeaderNames()
                    .stream()
                    .map(header -> header.toLowerCase(Locale.ROOT))
                    .toList();

            List<String> missing = COLUMNS.stream()
                    .filter(column -> !present.contains(column.toLowerCase(Locale.ROOT)))
                    .toList();

            if (!missing.isEmpty()) {
                throw new InvalidFileException(
                        "Missing required column(s): " + String.join(", ", missing)
                                + ". Expected header: " + String.join(",", COLUMNS));
            }

            List<CSVRecord> rows = parser.getRecords();

            if (rows.isEmpty()) {
                throw new InvalidFileException("The CSV file contains no product rows");
            }

            return new ParsedCsv(rows, present.size());

        } catch (IOException | UncheckedIOException
                 | IllegalArgumentException | IllegalStateException ex) {
            throw new InvalidFileException("The file is not a valid CSV file: " + ex.getMessage());
        }
    }

    private ProductRequest toRequest(CSVRecord row, int columnCount) {

        if (row.size() != columnCount) {
            throw new InvalidRowException(
                    "Expected " + columnCount + " columns but found " + row.size()
                            + ". Put double quotes around values that contain commas.");
        }

        List<String> problems = new ArrayList<>();
        ProductRequest request = new ProductRequest();
        request.setName(row.get("name"));
        request.setDescription(row.get("description"));
        request.setCategory(row.get("category"));

        try {
            request.setPrice(new BigDecimal(row.get("price")));
        } catch (NumberFormatException ex) {
            problems.add("price '" + row.get("price") + "' is not a number");
        }

        try {
            request.setStock(Integer.valueOf(row.get("stockQuantity")));
        } catch (NumberFormatException ex) {
            problems.add("stockQuantity '" + row.get("stockQuantity") + "' is not a whole number");
        }

        validator.validate(request)
                .stream()
                // A number that failed to parse has already been reported above.
                .filter(violation -> violation.getInvalidValue() != null)
                .map(this::describe)
                .sorted()
                .forEach(problems::add);

        if (!problems.isEmpty()) {
            throw new InvalidRowException(String.join("; ", problems));
        }

        return request;
    }

    private String describe(ConstraintViolation<ProductRequest> violation) {
        String field = violation.getPropertyPath().toString();
        return (field.equals("stock") ? "stockQuantity" : field) + " " + violation.getMessage();
    }

    /** Line the row starts on; quoted values may span lines, so counting rows is not enough. */
    private static long lineNumber(String text, CSVRecord row) {
        int start = (int) row.getCharacterPosition();
        while (start < text.length() && Character.isWhitespace(text.charAt(start))) {
            start++;
        }
        return 1 + text.substring(0, start).chars().filter(c -> c == '\n').count();
    }

    private record ParsedCsv(List<CSVRecord> rows, int columnCount) {
    }

    private static class InvalidRowException extends RuntimeException {
        InvalidRowException(String message) {
            super(message);
        }
    }
}
