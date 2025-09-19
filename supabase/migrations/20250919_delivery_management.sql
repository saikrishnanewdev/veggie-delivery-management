-- Enhanced Delivery Management Schema
-- This migration adds comprehensive delivery tracking functionality

-- Add delivery_boy role to existing app_role enum
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'delivery_boy';

-- Create order status enum to include delivery statuses
CREATE TYPE public.order_status AS ENUM (
  'pending',           -- Order placed, waiting for confirmation
  'confirmed',         -- Order confirmed by admin
  'preparing',         -- Order being prepared
  'assigned',          -- Assigned to delivery boy
  'out_for_delivery',  -- Delivery boy picked up and on the way
  'delivered',         -- Successfully delivered
  'cancelled',         -- Order cancelled
  'delivery_failed'    -- Delivery attempt failed
);

-- Add more fields to orders table for delivery management
ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS address TEXT,
ADD COLUMN IF NOT EXISTS digipin TEXT,
ADD COLUMN IF NOT EXISTS mobile_number TEXT,
ADD COLUMN IF NOT EXISTS delivery_notes TEXT,
ADD COLUMN IF NOT EXISTS delivery_time_slot TEXT,
ADD COLUMN IF NOT EXISTS estimated_delivery_time TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS actual_delivery_time TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS delivery_rating INTEGER CHECK (delivery_rating >= 1 AND delivery_rating <= 5),
ADD COLUMN IF NOT EXISTS delivery_feedback TEXT;

-- Update the status column to use the new enum
-- First remove the default constraint
ALTER TABLE public.orders ALTER COLUMN status DROP DEFAULT;

-- Remove the existing CHECK constraint on status column
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_status_check;

-- Then change the column type
ALTER TABLE public.orders 
ALTER COLUMN status TYPE public.order_status USING status::public.order_status;

-- Add back the default value with the new enum type
ALTER TABLE public.orders ALTER COLUMN status SET DEFAULT 'pending'::public.order_status;

-- Create delivery_boys table
CREATE TABLE IF NOT EXISTS public.delivery_boys (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  mobile_number TEXT NOT NULL UNIQUE,
  vehicle_type TEXT CHECK (vehicle_type IN ('bike', 'auto', 'cycle', 'van')),
  vehicle_number TEXT,
  is_active BOOLEAN DEFAULT true,
  current_location_lat DECIMAL(10, 8),
  current_location_lng DECIMAL(11, 8),
  max_orders_per_trip INTEGER DEFAULT 5,
  rating DECIMAL(3, 2) DEFAULT 0.0,
  total_deliveries INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create delivery_assignments table
CREATE TABLE IF NOT EXISTS public.delivery_assignments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  delivery_boy_id UUID NOT NULL REFERENCES public.delivery_boys(id) ON DELETE CASCADE,
  assigned_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  pickup_time TIMESTAMP WITH TIME ZONE,
  delivery_time TIMESTAMP WITH TIME ZONE,
  delivery_notes TEXT,
  customer_rating INTEGER CHECK (customer_rating >= 1 AND customer_rating <= 5),
  customer_feedback TEXT,
  delivery_boy_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(order_id) -- One delivery assignment per order
);

-- Create delivery_tracking table for real-time tracking
CREATE TABLE IF NOT EXISTS public.delivery_tracking (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  delivery_assignment_id UUID NOT NULL REFERENCES public.delivery_assignments(id) ON DELETE CASCADE,
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create delivery_routes table for route optimization
CREATE TABLE IF NOT EXISTS public.delivery_routes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  delivery_boy_id UUID NOT NULL REFERENCES public.delivery_boys(id) ON DELETE CASCADE,
  route_date DATE NOT NULL,
  order_ids UUID[] NOT NULL, -- Array of order IDs in delivery sequence
  estimated_distance_km DECIMAL(8, 2),
  estimated_duration_minutes INTEGER,
  actual_distance_km DECIMAL(8, 2),
  actual_duration_minutes INTEGER,
  route_status TEXT CHECK (route_status IN ('planned', 'in_progress', 'completed', 'cancelled')) DEFAULT 'planned',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security for new tables
ALTER TABLE public.delivery_boys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_tracking ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_routes ENABLE ROW LEVEL SECURITY;

-- RLS Policies for delivery_boys
CREATE POLICY "Admins can manage delivery boys" ON public.delivery_boys
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Delivery boys can view their own profile" ON public.delivery_boys
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Delivery boys can update their own profile" ON public.delivery_boys
  FOR UPDATE USING (auth.uid() = user_id);

-- RLS Policies for delivery_assignments
CREATE POLICY "Admins can manage delivery assignments" ON public.delivery_assignments
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Delivery boys can view their assignments" ON public.delivery_assignments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.delivery_boys 
      WHERE delivery_boys.id = delivery_assignments.delivery_boy_id 
      AND delivery_boys.user_id = auth.uid()
    )
  );

CREATE POLICY "Delivery boys can update their assignments" ON public.delivery_assignments
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.delivery_boys 
      WHERE delivery_boys.id = delivery_assignments.delivery_boy_id 
      AND delivery_boys.user_id = auth.uid()
    )
  );

CREATE POLICY "Customers can view their order assignments" ON public.delivery_assignments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders 
      WHERE orders.id = delivery_assignments.order_id 
      AND orders.user_id = auth.uid()
    )
  );

-- RLS Policies for delivery_tracking
CREATE POLICY "Admins can view all delivery tracking" ON public.delivery_tracking
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Delivery boys can manage their tracking" ON public.delivery_tracking
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.delivery_assignments da
      JOIN public.delivery_boys db ON db.id = da.delivery_boy_id
      WHERE da.id = delivery_tracking.delivery_assignment_id 
      AND db.user_id = auth.uid()
    )
  );

CREATE POLICY "Customers can view tracking for their orders" ON public.delivery_tracking
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.delivery_assignments da
      JOIN public.orders o ON o.id = da.order_id
      WHERE da.id = delivery_tracking.delivery_assignment_id 
      AND o.user_id = auth.uid()
    )
  );

-- RLS Policies for delivery_routes
CREATE POLICY "Admins can manage delivery routes" ON public.delivery_routes
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Delivery boys can view their routes" ON public.delivery_routes
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.delivery_boys 
      WHERE delivery_boys.id = delivery_routes.delivery_boy_id 
      AND delivery_boys.user_id = auth.uid()
    )
  );

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_delivery_assignments_order_id ON public.delivery_assignments(order_id);
CREATE INDEX IF NOT EXISTS idx_delivery_assignments_delivery_boy_id ON public.delivery_assignments(delivery_boy_id);
CREATE INDEX IF NOT EXISTS idx_delivery_tracking_assignment_id ON public.delivery_tracking(delivery_assignment_id);
CREATE INDEX IF NOT EXISTS idx_delivery_tracking_timestamp ON public.delivery_tracking(timestamp);
CREATE INDEX IF NOT EXISTS idx_delivery_routes_delivery_boy_date ON public.delivery_routes(delivery_boy_id, route_date);

-- Create functions for automatic updates
CREATE OR REPLACE FUNCTION update_delivery_boy_location(
  _delivery_boy_id UUID,
  _lat DECIMAL(10, 8),
  _lng DECIMAL(11, 8)
) RETURNS VOID AS $$
BEGIN
  UPDATE public.delivery_boys 
  SET 
    current_location_lat = _lat,
    current_location_lng = _lng,
    updated_at = now()
  WHERE id = _delivery_boy_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to automatically update order status when assignment changes
CREATE OR REPLACE FUNCTION update_order_status_on_assignment() 
RETURNS TRIGGER AS $$
BEGIN
  -- When a delivery assignment is created, update order status to 'assigned'
  IF TG_OP = 'INSERT' THEN
    UPDATE public.orders 
    SET status = 'assigned'::public.order_status
    WHERE id = NEW.order_id;
    RETURN NEW;
  END IF;
  
  -- When pickup_time is updated, change status to 'out_for_delivery'
  IF TG_OP = 'UPDATE' AND OLD.pickup_time IS NULL AND NEW.pickup_time IS NOT NULL THEN
    UPDATE public.orders 
    SET status = 'out_for_delivery'::public.order_status
    WHERE id = NEW.order_id;
    RETURN NEW;
  END IF;
  
  -- When delivery_time is updated, change status to 'delivered'
  IF TG_OP = 'UPDATE' AND OLD.delivery_time IS NULL AND NEW.delivery_time IS NOT NULL THEN
    UPDATE public.orders 
    SET 
      status = 'delivered'::public.order_status,
      actual_delivery_time = NEW.delivery_time
    WHERE id = NEW.order_id;
    
    -- Update delivery boy stats
    UPDATE public.delivery_boys 
    SET 
      total_deliveries = total_deliveries + 1,
      updated_at = now()
    WHERE id = NEW.delivery_boy_id;
    
    RETURN NEW;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for automatic order status updates
DROP TRIGGER IF EXISTS trigger_update_order_status_on_assignment ON public.delivery_assignments;
CREATE TRIGGER trigger_update_order_status_on_assignment
  AFTER INSERT OR UPDATE ON public.delivery_assignments
  FOR EACH ROW EXECUTE FUNCTION update_order_status_on_assignment();

-- Insert sample delivery boys (optional)
INSERT INTO public.delivery_boys (name, mobile_number, vehicle_type, vehicle_number, is_active) VALUES
  ('Ravi Kumar', '+91-9876543210', 'bike', 'AP39-1234', true),
  ('Suresh Reddy', '+91-9876543211', 'auto', 'AP39-5678', true),
  ('Mahesh Singh', '+91-9876543212', 'bike', 'AP39-9012', true)
ON CONFLICT (mobile_number) DO NOTHING;