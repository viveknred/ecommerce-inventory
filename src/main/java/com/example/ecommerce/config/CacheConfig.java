package com.example.ecommerce.config;

import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.concurrent.ConcurrentMapCacheManager;
import org.springframework.cache.transaction.TransactionAwareCacheManagerProxy;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@EnableCaching
public class CacheConfig {

    /**
     * Defers evictions until the surrounding transaction commits. Checkout
     * adjusts stock inside a larger transaction; evicting before that commits
     * would let a concurrent catalogue read cache the old stock again.
     */
    @Bean
    public CacheManager cacheManager() {
        return new TransactionAwareCacheManagerProxy(
                new ConcurrentMapCacheManager("products", "product")
        );
    }
}
