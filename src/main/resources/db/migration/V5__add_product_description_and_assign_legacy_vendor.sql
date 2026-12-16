-- Phase 1 Angular frontend support: a long-form product description and a
-- vendor attribution for catalogue products created before the marketplace phase.

ALTER TABLE products
    ADD COLUMN description TEXT NULL;

INSERT INTO vendors (
    business_name,
    support_email,
    logo_url,
    rating_average,
    is_verified,
    created_at
)
SELECT
    'Marketplace Catalog',
    'catalog@example.com',
    NULL,
    0.0,
    TRUE,
    NOW(6)
WHERE EXISTS (SELECT 1 FROM products WHERE vendor_id IS NULL)
  AND NOT EXISTS (SELECT 1 FROM vendors WHERE business_name = 'Marketplace Catalog');

UPDATE products
SET vendor_id = (
    SELECT id
    FROM vendors
    WHERE business_name = 'Marketplace Catalog'
)
WHERE vendor_id IS NULL
  AND EXISTS (
      SELECT 1
      FROM vendors
      WHERE business_name = 'Marketplace Catalog'
  );
