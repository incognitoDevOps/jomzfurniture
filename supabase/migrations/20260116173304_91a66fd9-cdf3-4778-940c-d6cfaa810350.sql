-- Add expected delivery date and snooze fields to orders table
ALTER TABLE public.orders
ADD COLUMN expected_delivery_date timestamp with time zone,
ADD COLUMN delivery_snoozed_at timestamp with time zone,
ADD COLUMN delivery_snooze_reason text;

-- Add index for efficient deadline queries
CREATE INDEX idx_orders_expected_delivery ON public.orders (expected_delivery_date) 
WHERE expected_delivery_date IS NOT NULL AND status NOT IN ('delivered', 'cancelled');