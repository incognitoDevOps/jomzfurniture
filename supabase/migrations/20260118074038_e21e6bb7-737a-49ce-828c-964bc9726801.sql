-- Add 'pesapal' to payment_method enum
ALTER TYPE public.payment_method ADD VALUE IF NOT EXISTS 'pesapal';

-- Add order_type column to distinguish between normal orders and pre-orders
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'order_type') THEN
        CREATE TYPE public.order_type AS ENUM ('normal', 'preorder');
    END IF;
END $$;

-- Add order_type column to orders table
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS order_type public.order_type NOT NULL DEFAULT 'normal';