-- Drop the foreign key constraint on orders.user_id to allow guest checkout
-- The user_id will still be stored but won't require a matching auth.users record
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_user_id_fkey;