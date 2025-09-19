-- Sample service areas and products for location-based filtering
-- Run this after creating the main tables

-- Insert sample service areas
INSERT INTO public.service_areas (pincode, place, city, state, active) VALUES
    ('533435', 'Jaggampeta', 'East Godavari', 'Andhra Pradesh', true),
    ('533103', 'Kakinada', 'East Godavari', 'Andhra Pradesh', true),
    ('533001', 'Rajahmundry', 'East Godavari', 'Andhra Pradesh', true),
    ('533216', 'Amalapuram', 'East Godavari', 'Andhra Pradesh', true),
    ('533345', 'Mandapeta', 'East Godavari', 'Andhra Pradesh', true)
ON CONFLICT (pincode) DO UPDATE SET
    place = EXCLUDED.place,
    city = EXCLUDED.city,
    state = EXCLUDED.state,
    active = EXCLUDED.active;

-- Update existing products with pincode data
UPDATE public.products SET 
    pincode = '533435',
    pincodes = ARRAY['533435', '533103']
WHERE name ILIKE '%tomato%' OR name ILIKE '%potato%';

UPDATE public.products SET 
    pincode = '533103',
    pincodes = ARRAY['533103', '533001', '533435']
WHERE name ILIKE '%onion%' OR name ILIKE '%carrot%';

UPDATE public.products SET 
    pincode = '533001',
    pincodes = ARRAY['533001', '533216']
WHERE name ILIKE '%cabbage%' OR name ILIKE '%cauliflower%';

-- Insert sample products for specific locations
INSERT INTO public.products (name, price, stock, image_url, category, available, pincode, pincodes) VALUES
    ('Fresh Tomatoes', 40.00, 50, '/placeholder.svg', 'per kg', true, '533435', ARRAY['533435', '533103']),
    ('Green Chillies', 80.00, 30, '/placeholder.svg', 'per kg', true, '533435', ARRAY['533435', '533103', '533001']),
    ('Coriander Leaves', 20.00, 25, '/placeholder.svg', 'per bunch', true, '533435', ARRAY['533435']),
    ('Red Onions', 35.00, 40, '/placeholder.svg', 'per kg', true, '533103', ARRAY['533103', '533001', '533435']),
    ('White Onions', 45.00, 30, '/placeholder.svg', 'per kg', true, '533103', ARRAY['533103', '533216']),
    ('Ginger', 120.00, 20, '/placeholder.svg', 'per kg', true, '533001', ARRAY['533001', '533216', '533345']),
    ('Garlic', 150.00, 15, '/placeholder.svg', 'per kg', true, '533001', ARRAY['533001', '533103']),
    ('Spinach', 25.00, 35, '/placeholder.svg', 'per bunch', true, '533216', ARRAY['533216', '533345']),
    ('Mint Leaves', 15.00, 20, '/placeholder.svg', 'per bunch', true, '533345', ARRAY['533345', '533216']),
    ('Curry Leaves', 10.00, 40, '/placeholder.svg', 'per bunch', true, '533435', ARRAY['533435', '533103', '533001'])
ON CONFLICT (name) DO UPDATE SET
    price = EXCLUDED.price,
    stock = EXCLUDED.stock,
    pincode = EXCLUDED.pincode,
    pincodes = EXCLUDED.pincodes;

-- Ensure all products have proper availability flags
UPDATE public.products SET available = true WHERE available IS NULL;

COMMENT ON TABLE public.service_areas IS 'Defines geographic areas where delivery service is available';
COMMENT ON COLUMN public.products.pincode IS 'Primary pincode where this product is available';
COMMENT ON COLUMN public.products.pincodes IS 'Array of all pincodes where this product is available';