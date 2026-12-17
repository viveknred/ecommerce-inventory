package com.example.ecommerce.repository;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import com.example.ecommerce.entity.Product;

public interface ProductRepository
        extends JpaRepository<Product, Long>,
                JpaSpecificationExecutor<Product> {

    List<Product> findByIsActiveTrueAndStockLessThan(Integer stock);

    Page<Product> findByVendorId(Long vendorId, Pageable pageable);

    Page<Product> findByVendorIdAndIsActiveTrue(Long vendorId, Pageable pageable);

    List<Product> findByVendorId(Long vendorId);

    long countByVendorIdAndIsActiveTrue(Long vendorId);

    long countByVendorIdAndIsActiveTrueAndStockLessThan(Long vendorId, Integer stock);

    boolean existsByVendorId(Long vendorId);
}
