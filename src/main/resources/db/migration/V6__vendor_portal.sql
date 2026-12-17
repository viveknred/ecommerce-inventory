-- ============================================================
-- V6: Frontend Phase 2 - Vendor portal
--
--  * products.is_active          soft delete, keeps order history intact
--  * order_items.status          per-vendor fulfilment lifecycle
--  * order_items.vendor_id       owner at purchase time
--  * webhook_subscriptions       outgoing vendor webhooks
-- ============================================================

ALTER TABLE products
    ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1;

CREATE INDEX idx_products_vendor_active ON products (vendor_id, is_active);

ALTER TABLE order_items
    ADD COLUMN status     VARCHAR(32) NOT NULL DEFAULT 'PLACED',
    ADD COLUMN updated_at DATETIME(6) NULL,
    ADD COLUMN vendor_id  BIGINT      NULL;

-- Existing rows inherit their fulfilment state from the parent order.
UPDATE order_items oi
    JOIN orders o ON o.id = oi.order_id
    JOIN products p ON p.id = oi.product_id
SET oi.status     = CASE o.status
                        WHEN 'SHIPPED' THEN 'SHIPPED'
                        WHEN 'CANCELLED' THEN 'CANCELLED'
                        ELSE 'PLACED'
                    END,
    oi.updated_at = o.order_date,
    oi.vendor_id  = p.vendor_id;

ALTER TABLE order_items
    MODIFY COLUMN updated_at DATETIME(6) NOT NULL;

ALTER TABLE order_items
    ADD CONSTRAINT fk_order_items_vendor FOREIGN KEY (vendor_id) REFERENCES vendors (id);

CREATE INDEX idx_order_items_vendor_status ON order_items (vendor_id, status);

CREATE TABLE webhook_subscriptions (
    id         BIGINT        NOT NULL AUTO_INCREMENT,
    vendor_id  BIGINT        NOT NULL,
    target_url VARCHAR(2048) NOT NULL,
    secret     VARCHAR(128)  NOT NULL,
    is_active  TINYINT(1)    NOT NULL DEFAULT 1,
    created_at DATETIME(6)   NOT NULL,
    CONSTRAINT pk_webhook_subscriptions PRIMARY KEY (id),
    CONSTRAINT fk_webhook_subscriptions_vendor FOREIGN KEY (vendor_id) REFERENCES vendors (id)
) ENGINE = InnoDB;

CREATE TABLE webhook_subscription_events (
    subscription_id BIGINT      NOT NULL,
    event_type      VARCHAR(32) NOT NULL,
    CONSTRAINT pk_webhook_subscription_events PRIMARY KEY (subscription_id, event_type),
    CONSTRAINT fk_webhook_events_subscription FOREIGN KEY (subscription_id)
        REFERENCES webhook_subscriptions (id) ON DELETE CASCADE
) ENGINE = InnoDB;
