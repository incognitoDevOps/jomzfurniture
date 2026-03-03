-- Add is_active status to user_roles for account management
ALTER TABLE public.user_roles ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;
ALTER TABLE public.user_roles ADD COLUMN IF NOT EXISTS suspended_at timestamp with time zone;
ALTER TABLE public.user_roles ADD COLUMN IF NOT EXISTS suspended_reason text;

-- Add salesperson_id to orders to track who made the sale
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS salesperson_id uuid REFERENCES auth.users(id);

-- Create helper functions for role checks
CREATE OR REPLACE FUNCTION public.is_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = 'admin'
      AND is_active = true
  )
$$;

CREATE OR REPLACE FUNCTION public.is_sales_manager(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = 'sales_manager'
      AND is_active = true
  )
$$;

CREATE OR REPLACE FUNCTION public.is_sales_person(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = 'sales_person'
      AND is_active = true
  )
$$;

CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role IN ('admin', 'sales_manager', 'sales_person')
      AND is_active = true
  )
$$;

CREATE OR REPLACE FUNCTION public.can_manage_stock(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role IN ('admin', 'sales_manager')
      AND is_active = true
  )
$$;

-- Update product policies
DROP POLICY IF EXISTS "Admins can insert products" ON public.products;
DROP POLICY IF EXISTS "Admins can update products" ON public.products;
DROP POLICY IF EXISTS "Admins can delete products" ON public.products;
DROP POLICY IF EXISTS "Admins can view all products" ON public.products;

CREATE POLICY "Staff can view all products" ON public.products 
FOR SELECT USING (public.is_staff(auth.uid()));

CREATE POLICY "Admin and Sales Manager can insert products" ON public.products 
FOR INSERT WITH CHECK (public.can_manage_stock(auth.uid()));

CREATE POLICY "Admin and Sales Manager can update products" ON public.products 
FOR UPDATE USING (public.can_manage_stock(auth.uid()));

CREATE POLICY "Only Admin can delete products" ON public.products 
FOR DELETE USING (public.is_admin(auth.uid()));

-- Update category policies
DROP POLICY IF EXISTS "Admins can insert categories" ON public.categories;
DROP POLICY IF EXISTS "Admins can update categories" ON public.categories;
DROP POLICY IF EXISTS "Admins can delete categories" ON public.categories;

CREATE POLICY "Only Admin can insert categories" ON public.categories 
FOR INSERT WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY "Only Admin can update categories" ON public.categories 
FOR UPDATE USING (public.is_admin(auth.uid()));

CREATE POLICY "Only Admin can delete categories" ON public.categories 
FOR DELETE USING (public.is_admin(auth.uid()));

-- Update subcategory policies
DROP POLICY IF EXISTS "Admins can insert subcategories" ON public.subcategories;
DROP POLICY IF EXISTS "Admins can update subcategories" ON public.subcategories;
DROP POLICY IF EXISTS "Admins can delete subcategories" ON public.subcategories;

CREATE POLICY "Only Admin can insert subcategories" ON public.subcategories 
FOR INSERT WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY "Only Admin can update subcategories" ON public.subcategories 
FOR UPDATE USING (public.is_admin(auth.uid()));

CREATE POLICY "Only Admin can delete subcategories" ON public.subcategories 
FOR DELETE USING (public.is_admin(auth.uid()));

-- Update order policies
DROP POLICY IF EXISTS "Admins can view all orders" ON public.orders;
DROP POLICY IF EXISTS "Admins can update orders" ON public.orders;

CREATE POLICY "Staff can view all orders" ON public.orders 
FOR SELECT USING (public.is_staff(auth.uid()));

CREATE POLICY "Admin can update orders" ON public.orders 
FOR UPDATE USING (public.is_admin(auth.uid()));

-- Update user_roles policies
DROP POLICY IF EXISTS "Admins can view all roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can insert roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can update roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can delete roles" ON public.user_roles;

CREATE POLICY "Admin can view all roles" ON public.user_roles 
FOR SELECT USING (public.is_admin(auth.uid()));

CREATE POLICY "Admin can insert roles" ON public.user_roles 
FOR INSERT WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY "Admin can update roles" ON public.user_roles 
FOR UPDATE USING (public.is_admin(auth.uid()));

CREATE POLICY "Admin can delete roles" ON public.user_roles 
FOR DELETE USING (public.is_admin(auth.uid()));

-- Update variant types policies
DROP POLICY IF EXISTS "Admins can insert variant types" ON public.variant_types;
DROP POLICY IF EXISTS "Admins can update variant types" ON public.variant_types;
DROP POLICY IF EXISTS "Admins can delete variant types" ON public.variant_types;

CREATE POLICY "Only Admin can insert variant types" ON public.variant_types 
FOR INSERT WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY "Only Admin can update variant types" ON public.variant_types 
FOR UPDATE USING (public.is_admin(auth.uid()));

CREATE POLICY "Only Admin can delete variant types" ON public.variant_types 
FOR DELETE USING (public.is_admin(auth.uid()));

-- Update product_variants policies
DROP POLICY IF EXISTS "Admins can insert product variants" ON public.product_variants;
DROP POLICY IF EXISTS "Admins can update product variants" ON public.product_variants;
DROP POLICY IF EXISTS "Admins can delete product variants" ON public.product_variants;

CREATE POLICY "Admin and Sales Manager can insert product variants" ON public.product_variants 
FOR INSERT WITH CHECK (public.can_manage_stock(auth.uid()));

CREATE POLICY "Admin and Sales Manager can update product variants" ON public.product_variants 
FOR UPDATE USING (public.can_manage_stock(auth.uid()));

CREATE POLICY "Only Admin can delete product variants" ON public.product_variants 
FOR DELETE USING (public.is_admin(auth.uid()));

-- Update profiles policies
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;

CREATE POLICY "Admin can view all profiles" ON public.profiles 
FOR SELECT USING (public.is_admin(auth.uid()));

-- Update site_settings policies
DROP POLICY IF EXISTS "Admins can insert settings" ON public.site_settings;
DROP POLICY IF EXISTS "Admins can update settings" ON public.site_settings;
DROP POLICY IF EXISTS "Admins can delete settings" ON public.site_settings;

CREATE POLICY "Only Admin can insert settings" ON public.site_settings 
FOR INSERT WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY "Only Admin can update settings" ON public.site_settings 
FOR UPDATE USING (public.is_admin(auth.uid()));

CREATE POLICY "Only Admin can delete settings" ON public.site_settings 
FOR DELETE USING (public.is_admin(auth.uid()));

-- Storage policies update
DROP POLICY IF EXISTS "Admins can upload site assets" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update site assets" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete site assets" ON storage.objects;
DROP POLICY IF EXISTS "Admins can upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update product images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete product images" ON storage.objects;

CREATE POLICY "Admin can upload site assets" ON storage.objects 
FOR INSERT WITH CHECK (bucket_id = 'site-assets' AND public.is_admin(auth.uid()));

CREATE POLICY "Admin can update site assets" ON storage.objects 
FOR UPDATE USING (bucket_id = 'site-assets' AND public.is_admin(auth.uid()));

CREATE POLICY "Admin can delete site assets" ON storage.objects 
FOR DELETE USING (bucket_id = 'site-assets' AND public.is_admin(auth.uid()));

CREATE POLICY "Staff can upload product images" ON storage.objects 
FOR INSERT WITH CHECK (bucket_id = 'product-images' AND public.can_manage_stock(auth.uid()));

CREATE POLICY "Staff can update product images" ON storage.objects 
FOR UPDATE USING (bucket_id = 'product-images' AND public.can_manage_stock(auth.uid()));

CREATE POLICY "Admin can delete product images" ON storage.objects 
FOR DELETE USING (bucket_id = 'product-images' AND public.is_admin(auth.uid()));