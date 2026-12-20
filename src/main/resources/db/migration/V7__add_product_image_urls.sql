-- ============================================================
-- V7: Image URLs for the catalogue products
-- Only fills products without an image, so uploaded images are kept.
-- ============================================================

UPDATE products
SET image_url = 'https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-1.jpg'
WHERE name = 'iPhone 15' AND (image_url IS NULL OR image_url = '');

UPDATE products
SET image_url = 'https://fdn2.gsmarena.com/vv/pics/samsung/samsung-galaxy-s24-5g-sm-s921-1.jpg'
WHERE name = 'Samsung Galaxy S24' AND (image_url IS NULL OR image_url = '');

UPDATE products
SET image_url = 'https://fdn2.gsmarena.com/vv/pics/oneplus/oneplus-12-1.jpg'
WHERE name = 'OnePlus 12' AND (image_url IS NULL OR image_url = '');

UPDATE products
SET image_url = 'https://fdn2.gsmarena.com/vv/pics/xiaomi/xiaomi-redmi-note-13-4g-1.jpg'
WHERE name = 'Redmi Note 13' AND (image_url IS NULL OR image_url = '');

UPDATE products
SET image_url = 'https://fdn2.gsmarena.com/vv/pics/oppo/oppo-find-x10-pro-max-1.jpg'
WHERE name LIKE '%Find X10 Pro Max%' AND (image_url IS NULL OR image_url = '');

UPDATE products
SET image_url = 'https://i.dell.com/is/image/DellContent/content/dam/ss2/product-images/dell-client-products/notebooks/dell-pro/pv15250/media-gallery/notebook-pv15250-nt-laptop-bk-plastic-gallery-1.png?fmt=png-alpha&wid=600'
WHERE name = 'Dell Laptop' AND (image_url IS NULL OR image_url = '');

-- Photo by Kskhh, CC BY-SA 4.0, Wikimedia Commons: File:HP ENVY 14 eb0001nx Laptop.jpg
UPDATE products
SET image_url = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3d/HP_ENVY_14_eb0001nx_Laptop.jpg/500px-HP_ENVY_14_eb0001nx_Laptop.jpg'
WHERE name = 'HP Laptop' AND (image_url IS NULL OR image_url = '');
