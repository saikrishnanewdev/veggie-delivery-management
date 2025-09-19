-- Complete diagnostic and fix script for veggie van location system
-- Run this in Supabase SQL Editor to ensure everything is properly set up

-- 1. Check current state of service_areas table
SELECT 'Current service_areas' as info, * FROM service_areas ORDER BY pincode;

-- 2. Check current state of products table
SELECT 'Current products' as info, name, pincode, pincodes FROM products WHERE pincode IS NOT NULL OR pincodes IS NOT NULL;

-- 3. Ensure service_areas table has proper data (using existing structure)
INSERT INTO service_areas (pincode, place, city, state) VALUES
    ('533435', 'Rajahmundry', 'Rajahmundry', 'Andhra Pradesh'),
    ('533436', 'Rajahmundry', 'Rajahmundry', 'Andhra Pradesh'),
    ('520001', 'Vijayawada', 'Vijayawada', 'Andhra Pradesh'),
    ('522001', 'Guntur', 'Guntur', 'Andhra Pradesh'),
    ('524001', 'Nellore', 'Nellore', 'Andhra Pradesh'),
    ('530001', 'Visakhapatnam', 'Visakhapatnam', 'Andhra Pradesh'),
    ('515001', 'Anantapur', 'Anantapur', 'Andhra Pradesh'),
    ('518001', 'Kurnool', 'Kurnool', 'Andhra Pradesh'),
    ('516001', 'Kadapa', 'Kadapa', 'Andhra Pradesh'),
    ('517501', 'Tirupati', 'Tirupati', 'Andhra Pradesh')
ON CONFLICT (pincode, place) DO UPDATE SET
    city = EXCLUDED.city,
    state = EXCLUDED.state,
    updated_at = timezone('utc'::text, now());

-- 4. Add sample products with proper pincode mapping
INSERT INTO products (name, price, stock, image_url, category, available, pincode, pincodes) VALUES
    ('Fresh Tomatoes', 40.00, 50, '/placeholder.svg', 'per kg', true, '533435', ARRAY['533435', '533436']),
    ('Green Chillies', 80.00, 30, '/placeholder.svg', 'per kg', true, '533435', ARRAY['533435', '520001']),
    ('Coriander Leaves', 20.00, 25, '/placeholder.svg', 'per bunch', true, '533435', ARRAY['533435']),
    ('Red Onions', 35.00, 40, '/placeholder.svg', 'per kg', true, '520001', ARRAY['520001', '522001']),
    ('White Onions', 45.00, 30, '/placeholder.svg', 'per kg', true, '520001', ARRAY['520001', '533435']),
    ('Potatoes', 30.00, 60, '/placeholder.svg', 'per kg', true, '522001', ARRAY['522001', '520001']),
    ('Carrots', 50.00, 35, '/placeholder.svg', 'per kg', true, '522001', ARRAY['522001', '524001']),
    ('Ginger', 120.00, 20, '/placeholder.svg', 'per kg', true, '524001', ARRAY['524001', '530001']),
    ('Garlic', 150.00, 15, '/placeholder.svg', 'per kg', true, '530001', ARRAY['530001', '515001']),
    ('Spinach', 25.00, 35, '/placeholder.svg', 'per bunch', true, '515001', ARRAY['515001', '518001']),
    ('Mint Leaves', 15.00, 20, '/placeholder.svg', 'per bunch', true, '518001', ARRAY['518001', '516001']),
    ('Curry Leaves', 10.00, 40, '/placeholder.svg', 'per bunch', true, '516001', ARRAY['516001', '517501'])
ON CONFLICT (name) DO UPDATE SET
    price = EXCLUDED.price,
    stock = EXCLUDED.stock,
    pincode = EXCLUDED.pincode,
    pincodes = EXCLUDED.pincodes,
    available = EXCLUDED.available;

-- 5. Ensure all products are marked as available
UPDATE products SET available = true WHERE available IS NULL OR available = false;

-- 6. Final verification queries
SELECT 'Final service_areas count' as info, COUNT(*) as count FROM service_areas;
SELECT 'Final products count' as info, COUNT(*) as count FROM products WHERE available = true;
SELECT 'Products with location data' as info, COUNT(*) as count FROM products WHERE pincode IS NOT NULL OR pincodes IS NOT NULL;

-- 7. Show which products are available for each service area
SELECT 
    sa.place as service_area,
    sa.pincode,
    p.name as product_name,
    p.price
FROM service_areas sa
LEFT JOIN products p ON (p.pincode = sa.pincode OR sa.pincode = ANY(p.pincodes))
WHERE p.available = true
ORDER BY sa.place, p.name;