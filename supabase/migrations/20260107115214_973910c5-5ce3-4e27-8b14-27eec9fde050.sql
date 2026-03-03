-- Add Pesapal columns to orders table
ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS pesapal_order_tracking_id TEXT,
ADD COLUMN IF NOT EXISTS pesapal_merchant_reference TEXT,
ADD COLUMN IF NOT EXISTS pesapal_payment_method TEXT,
ADD COLUMN IF NOT EXISTS pesapal_confirmation_code TEXT;