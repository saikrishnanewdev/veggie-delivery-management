-- Add pincodes array field to products table
ALTER TABLE public.products 
ADD COLUMN pincodes TEXT[] DEFAULT '{}';

-- Migrate existing pincode data to pincodes array
UPDATE public.products 
SET pincodes = ARRAY[pincode] 
WHERE pincode IS NOT NULL AND pincode != '';

-- Keep the old pincode column for backward compatibility (you can remove it later)
-- ALTER TABLE public.products DROP COLUMN pincode;

-- Add index for better performance on array queries
CREATE INDEX idx_products_pincodes ON public.products USING GIN (pincodes);

-- Update RLS policies to work with array field (if needed)
-- The existing admin policies should still work fine