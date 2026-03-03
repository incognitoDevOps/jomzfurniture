
-- Create activity log type enum
CREATE TYPE public.activity_type AS ENUM (
  'user_login',
  'user_logout',
  'order_created',
  'order_updated',
  'order_confirmed',
  'order_status_changed',
  'payment_status_changed',
  'stock_added',
  'stock_updated',
  'product_created',
  'product_updated',
  'product_deleted'
);

-- Create activity logs table
CREATE TABLE public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  activity_type activity_type NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  description TEXT NOT NULL,
  metadata JSONB DEFAULT '{}',
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add order audit columns
ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS created_by_role TEXT DEFAULT 'customer',
ADD COLUMN IF NOT EXISTS confirmed_by UUID REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS confirmed_at TIMESTAMP WITH TIME ZONE;

-- Enable RLS on activity_logs
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- RLS: Staff can view all logs
CREATE POLICY "Staff can view all activity logs"
ON public.activity_logs
FOR SELECT
USING (is_staff(auth.uid()));

-- RLS: System/authenticated users can insert logs
CREATE POLICY "Authenticated users can insert logs"
ON public.activity_logs
FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

-- RLS: Only admin can delete logs
CREATE POLICY "Only admin can delete logs"
ON public.activity_logs
FOR DELETE
USING (is_admin(auth.uid()));

-- Update orders RLS to restrict editing confirmed orders
DROP POLICY IF EXISTS "Admin can update orders" ON public.orders;

CREATE POLICY "Admin can update non-confirmed orders"
ON public.orders
FOR UPDATE
USING (
  is_admin(auth.uid()) AND (
    status NOT IN ('confirmed', 'processing', 'shipped', 'delivered') 
    OR is_admin(auth.uid())
  )
);

-- Create index for faster log queries
CREATE INDEX idx_activity_logs_user_id ON public.activity_logs(user_id);
CREATE INDEX idx_activity_logs_entity ON public.activity_logs(entity_type, entity_id);
CREATE INDEX idx_activity_logs_created_at ON public.activity_logs(created_at DESC);
CREATE INDEX idx_activity_logs_type ON public.activity_logs(activity_type);

-- Function to log order confirmation
CREATE OR REPLACE FUNCTION public.log_order_confirmation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- When order status changes to confirmed, record who confirmed it
  IF NEW.status = 'confirmed' AND (OLD.status IS NULL OR OLD.status != 'confirmed') THEN
    NEW.confirmed_by := auth.uid();
    NEW.confirmed_at := now();
    
    -- Log the confirmation
    INSERT INTO public.activity_logs (user_id, activity_type, entity_type, entity_id, description, metadata)
    VALUES (
      auth.uid(),
      'order_confirmed',
      'order',
      NEW.id,
      'Order ' || NEW.order_number || ' confirmed',
      jsonb_build_object('order_number', NEW.order_number, 'previous_status', OLD.status)
    );
  END IF;
  
  -- Log status changes
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO public.activity_logs (user_id, activity_type, entity_type, entity_id, description, metadata)
    VALUES (
      auth.uid(),
      'order_status_changed',
      'order',
      NEW.id,
      'Order ' || NEW.order_number || ' status changed from ' || COALESCE(OLD.status::text, 'none') || ' to ' || NEW.status::text,
      jsonb_build_object('order_number', NEW.order_number, 'old_status', OLD.status, 'new_status', NEW.status)
    );
  END IF;
  
  -- Log payment status changes
  IF OLD.payment_status IS DISTINCT FROM NEW.payment_status THEN
    INSERT INTO public.activity_logs (user_id, activity_type, entity_type, entity_id, description, metadata)
    VALUES (
      auth.uid(),
      'payment_status_changed',
      'order',
      NEW.id,
      'Order ' || NEW.order_number || ' payment status changed to ' || NEW.payment_status::text,
      jsonb_build_object('order_number', NEW.order_number, 'old_status', OLD.payment_status, 'new_status', NEW.payment_status)
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Trigger for order changes
DROP TRIGGER IF EXISTS trigger_log_order_confirmation ON public.orders;
CREATE TRIGGER trigger_log_order_confirmation
  BEFORE UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.log_order_confirmation();

-- Function to log product/stock changes
CREATE OR REPLACE FUNCTION public.log_product_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.activity_logs (user_id, activity_type, entity_type, entity_id, description, metadata)
    VALUES (
      auth.uid(),
      'product_created',
      'product',
      NEW.id,
      'Product "' || NEW.name || '" created',
      jsonb_build_object('product_name', NEW.name, 'price', NEW.price, 'stock', NEW.stock_quantity)
    );
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    -- Log stock changes specifically
    IF OLD.stock_quantity IS DISTINCT FROM NEW.stock_quantity THEN
      INSERT INTO public.activity_logs (user_id, activity_type, entity_type, entity_id, description, metadata)
      VALUES (
        auth.uid(),
        'stock_updated',
        'product',
        NEW.id,
        'Stock for "' || NEW.name || '" changed from ' || OLD.stock_quantity || ' to ' || NEW.stock_quantity,
        jsonb_build_object('product_name', NEW.name, 'old_stock', OLD.stock_quantity, 'new_stock', NEW.stock_quantity)
      );
    ELSE
      INSERT INTO public.activity_logs (user_id, activity_type, entity_type, entity_id, description, metadata)
      VALUES (
        auth.uid(),
        'product_updated',
        'product',
        NEW.id,
        'Product "' || NEW.name || '" updated',
        jsonb_build_object('product_name', NEW.name)
      );
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.activity_logs (user_id, activity_type, entity_type, entity_id, description, metadata)
    VALUES (
      auth.uid(),
      'product_deleted',
      'product',
      OLD.id,
      'Product "' || OLD.name || '" deleted',
      jsonb_build_object('product_name', OLD.name)
    );
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

-- Trigger for product changes
DROP TRIGGER IF EXISTS trigger_log_product_changes ON public.products;
CREATE TRIGGER trigger_log_product_changes
  AFTER INSERT OR UPDATE OR DELETE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.log_product_changes();
