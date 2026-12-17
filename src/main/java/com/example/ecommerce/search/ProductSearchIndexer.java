package com.example.ecommerce.search;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.elasticsearch.core.ElasticsearchOperations;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import com.example.ecommerce.entity.Product;

/**
 * Mirrors products into Elasticsearch once the database change has committed.
 * MySQL is the source of truth: a search outage is logged and must not fail a
 * checkout. The index is rebuilt on the next startup.
 */
@Service
public class ProductSearchIndexer {

    private static final Logger LOGGER =
            LoggerFactory.getLogger(ProductSearchIndexer.class);

    private final ElasticsearchOperations operations;

    public ProductSearchIndexer(ElasticsearchOperations operations) {
        this.operations = operations;
    }

    public void index(Product product) {

        if (!Boolean.TRUE.equals(product.getIsActive())) {
            delete(product.getId());
            return;
        }

        Long vendorId =
                product.getVendor() != null
                        ? product.getVendor().getId()
                        : null;

        String vendorName =
                product.getVendor() != null
                        ? product.getVendor().getBusinessName()
                        : null;

        ProductDocument document =
                new ProductDocument(
                        String.valueOf(product.getId()),
                        product.getName(),
                        product.getCategory(),
                        product.getPrice(),
                        product.getStock(),
                        vendorId,
                        vendorName,
                        product.getRatingAverage(),
                        product.getReviewCount(),
                        product.getImageUrl()
                );

        afterCommit(product.getId(), () -> operations.save(document));
    }

    public void delete(Long productId) {
        afterCommit(
                productId,
                () -> operations.delete(
                        String.valueOf(productId),
                        ProductDocument.class
                )
        );
    }

    private void afterCommit(Long productId, Runnable action) {

        Runnable safeAction = () -> {
            try {
                action.run();
            } catch (RuntimeException ex) {
                LOGGER.warn(
                        "Search index update for product {} failed: {}",
                        productId,
                        ex.getMessage()
                );
            }
        };

        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            safeAction.run();
            return;
        }

        TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {

                    @Override
                    public void afterCommit() {
                        safeAction.run();
                    }
                }
        );
    }
}