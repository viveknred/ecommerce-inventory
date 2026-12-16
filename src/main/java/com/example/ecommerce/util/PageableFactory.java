package com.example.ecommerce.util;

import java.util.ArrayList;
import java.util.List;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

public final class PageableFactory {

    private static final int MAX_PAGE_SIZE = 100;

    private PageableFactory() {
    }

    public static Pageable build(
            int page,
            int size,
            List<String> sort,
            String defaultSortBy) {

        return build(page, size, sort, defaultSortBy, Sort.Direction.ASC);
    }

    public static Pageable build(
            int page,
            int size,
            List<String> sort,
            String defaultSortBy,
            Sort.Direction defaultDirection) {

        if (page < 0) {
            throw new IllegalArgumentException("Page must be greater than or equal to 0");
        }

        if (size < 1) {
            throw new IllegalArgumentException("Size must be greater than 0");
        }

        if (size > MAX_PAGE_SIZE) {
            throw new IllegalArgumentException("Size must not exceed " + MAX_PAGE_SIZE);
        }

        List<Sort.Order> orders = new ArrayList<>();

        if (sort != null) {
            for (int i = 0; i < sort.size(); i++) {
                String sortValue = sort.get(i);

                if (sortValue == null || sortValue.isBlank()) {
                    continue;
                }

                sortValue = sortValue.trim();

                if (isDirection(sortValue)) {
                    continue;
                }

                String[] parts = sortValue.split(",", -1);
                String property = parts[0].trim();
                Sort.Direction direction = Sort.Direction.ASC;

                if (parts.length > 1) {
                    String directionValue = parts[1].trim();
                    if (!directionValue.isBlank()) {
                        direction = Sort.Direction.fromString(directionValue);
                    }
                } else if (i + 1 < sort.size()) {
                    String possibleDirection = sort.get(i + 1);
                    if (possibleDirection != null && isDirection(possibleDirection.trim())) {
                        direction = Sort.Direction.fromString(possibleDirection.trim());
                        i++;
                    }
                }

                if (!property.isBlank()) {
                    orders.add(new Sort.Order(direction, property));
                }
            }
        }

        if (orders.isEmpty()) {
            orders.add(new Sort.Order(defaultDirection, defaultSortBy));
        }

        return PageRequest.of(page, size, Sort.by(orders));
    }

    private static boolean isDirection(String value) {
        return "asc".equalsIgnoreCase(value) || "desc".equalsIgnoreCase(value);
    }
}
