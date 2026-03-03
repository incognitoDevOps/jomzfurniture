
-- Create variant_types table for subcategory-specific variant configurations
CREATE TABLE public.variant_types (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  subcategory_id UUID NOT NULL REFERENCES public.subcategories(id) ON DELETE CASCADE,
  name TEXT NOT NULL, -- e.g., "Bed Size", "Table Size", "Sofa Configuration"
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(subcategory_id)
);

-- Create product_variants table for individual product variants
CREATE TABLE public.product_variants (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  name TEXT NOT NULL, -- e.g., "5x6", "6x6", "4x6"
  price NUMERIC NOT NULL, -- absolute price for this variant
  stock_quantity INTEGER NOT NULL DEFAULT 0,
  is_default BOOLEAN DEFAULT false,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.variant_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;

-- Variant types policies
CREATE POLICY "Variant types are viewable by everyone" 
ON public.variant_types FOR SELECT USING (true);

CREATE POLICY "Admins can insert variant types" 
ON public.variant_types FOR INSERT 
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update variant types" 
ON public.variant_types FOR UPDATE 
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete variant types" 
ON public.variant_types FOR DELETE 
USING (has_role(auth.uid(), 'admin'::app_role));

-- Product variants policies
CREATE POLICY "Product variants are viewable by everyone" 
ON public.product_variants FOR SELECT USING (true);

CREATE POLICY "Admins can insert product variants" 
ON public.product_variants FOR INSERT 
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update product variants" 
ON public.product_variants FOR UPDATE 
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete product variants" 
ON public.product_variants FOR DELETE 
USING (has_role(auth.uid(), 'admin'::app_role));

-- Add variant info to order_items
ALTER TABLE public.order_items 
ADD COLUMN variant_id UUID REFERENCES public.product_variants(id),
ADD COLUMN variant_name TEXT;

-- Create triggers for updated_at
CREATE TRIGGER update_variant_types_updated_at
BEFORE UPDATE ON public.variant_types
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_product_variants_updated_at
BEFORE UPDATE ON public.product_variants
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
