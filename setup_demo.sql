-- Quick setup script for delivery management demo
-- Run this once Supabase is running

-- Insert sample delivery boys
INSERT INTO public.delivery_boys (name, mobile_number, vehicle_type, vehicle_number, is_active) VALUES
  ('Ravi Kumar', '+91-9876543210', 'bike', 'AP39-1234', true),
  ('Suresh Reddy', '+91-9876543211', 'auto', 'AP39-5678', true),
  ('Mahesh Singh', '+91-9876543212', 'bike', 'AP39-9012', true)
ON CONFLICT (mobile_number) DO NOTHING;

-- Create a demo user first (you might need to sign up through the app)
-- This is just a reference for the user structure needed

-- Sample order (will need a valid user_id once user is created)
-- INSERT INTO public.orders (user_id, total_price, payment_method, status, delivery_address, delivery_pincode, delivery_phone)
-- VALUES 
--   ('user-id-here', 250.00, 'cash', 'pending', 'Flat 201, Green Valley Apartments, Madhapur, Hyderabad - 500081', '500081', '+91-9123456789');

-- Check if data was inserted
SELECT 'Delivery Boys Created:' as message, count(*) as count FROM delivery_boys;