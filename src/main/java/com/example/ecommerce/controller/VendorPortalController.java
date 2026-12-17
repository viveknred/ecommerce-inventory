package com.example.ecommerce.controller;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.example.ecommerce.dto.ActiveRequest;
import com.example.ecommerce.dto.CsvImportReport;
import com.example.ecommerce.dto.OrderItemStatusRequest;
import com.example.ecommerce.dto.ProductResponse;
import com.example.ecommerce.dto.StockUpdateRequest;
import com.example.ecommerce.dto.VendorDashboardResponse;
import com.example.ecommerce.dto.VendorOrderItemResponse;
import com.example.ecommerce.dto.VendorProfileRequest;
import com.example.ecommerce.dto.VendorResponse;
import com.example.ecommerce.entity.OrderItemStatus;
import com.example.ecommerce.service.OrderFulfillmentService;
import com.example.ecommerce.service.ProductCsvImportService;
import com.example.ecommerce.service.ProductService;
import com.example.ecommerce.service.VendorDashboardService;
import com.example.ecommerce.service.VendorService;
import com.example.ecommerce.util.PageableFactory;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

/**
 * Everything the signed-in vendor sees in the portal. The vendor is always
 * taken from the JWT, never from the request. Product create, update and
 * delete stay on {@code /api/v1/products}.
 */
@RestController
@RequestMapping("/api/v1/vendor")
@PreAuthorize("hasRole('VENDOR')")
@Tag(name = "Vendor portal", description = "Dashboard, profile, catalogue and fulfilment for ROLE_VENDOR")
public class VendorPortalController {

    private final VendorDashboardService dashboardService;
    private final VendorService vendorService;
    private final ProductService productService;
    private final ProductCsvImportService csvImportService;
    private final OrderFulfillmentService fulfillmentService;

    public VendorPortalController(
            VendorDashboardService dashboardService,
            VendorService vendorService,
            ProductService productService,
            ProductCsvImportService csvImportService,
            OrderFulfillmentService fulfillmentService) {
        this.dashboardService = dashboardService;
        this.vendorService = vendorService;
        this.productService = productService;
        this.csvImportService = csvImportService;
        this.fulfillmentService = fulfillmentService;
    }

    @GetMapping("/dashboard")
    @Operation(summary = "KPI summary")
    public VendorDashboardResponse dashboard() {
        return dashboardService.getSummary();
    }

    @GetMapping("/profile")
    @Operation(summary = "Own store profile")
    public VendorResponse profile() {
        return vendorService.getOwnProfile();
    }

    @PutMapping("/profile")
    @Operation(summary = "Update own store profile")
    public VendorResponse updateProfile(@Valid @RequestBody VendorProfileRequest request) {
        return vendorService.updateOwnProfile(request);
    }

    @GetMapping("/products")
    @Operation(summary = "Own products, including deactivated ones")
    public Page<ProductResponse> products(
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size,
            @RequestParam(name = "sort", required = false) List<String> sort) {
        return productService.getOwnProducts(PageableFactory.build(page, size, sort, "name"));
    }

    @GetMapping("/products/{id}")
    @Operation(summary = "One own product, including deactivated ones")
    public ProductResponse product(@PathVariable("id") Long id) {
        return productService.getOwnProduct(id);
    }

    @PatchMapping("/products/{id}/stock")
    @Operation(summary = "Set the stock of an own product")
    public ProductResponse updateStock(
            @PathVariable("id") Long id,
            @Valid @RequestBody StockUpdateRequest request) {
        return productService.setStock(id, request.stock());
    }

    @PatchMapping("/products/{id}/active")
    @Operation(summary = "Activate or deactivate an own product")
    public ProductResponse updateActive(
            @PathVariable("id") Long id,
            @Valid @RequestBody ActiveRequest request) {
        return productService.setActive(id, request.active());
    }

    @PostMapping(value = "/products/bulk-upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(
            summary = "Import products from a CSV file",
            description = "Columns: name,description,category,price,stockQuantity. "
                    + "Invalid rows are skipped and reported with their line number."
    )
    public CsvImportReport bulkUpload(@RequestParam("file") MultipartFile file) {
        return csvImportService.importProducts(file);
    }

    @GetMapping("/orders")
    @Operation(summary = "Own order line items, newest first")
    public Page<VendorOrderItemResponse> orders(
            @RequestParam(name = "status", required = false) OrderItemStatus status,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size) {
        return fulfillmentService.getOwnItems(
                status,
                PageableFactory.build(page, size, List.of("id,desc"), "id")
        );
    }

    @PatchMapping("/orders/items/{itemId}/status")
    @Operation(
            summary = "Advance or cancel an own line item",
            description = "403 for another vendor's item, 422 for an invalid transition."
    )
    public VendorOrderItemResponse updateItemStatus(
            @PathVariable("itemId") Long itemId,
            @Valid @RequestBody OrderItemStatusRequest request) {
        return fulfillmentService.updateOwnItemStatus(itemId, request.status());
    }
}
