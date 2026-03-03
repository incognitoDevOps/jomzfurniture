import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Tables, TablesInsert, TablesUpdate } from '@/integrations/supabase/types';

export type VariantType = Tables<'variant_types'>;
export type ProductVariant = Tables<'product_variants'>;

// Fetch variant type for a subcategory
export const useVariantType = (subcategoryId: string | null) => {
  return useQuery({
    queryKey: ['variant-type', subcategoryId],
    queryFn: async () => {
      if (!subcategoryId) return null;
      
      const { data, error } = await supabase
        .from('variant_types')
        .select('*')
        .eq('subcategory_id', subcategoryId)
        .maybeSingle();
      
      if (error) throw error;
      return data;
    },
    enabled: !!subcategoryId,
  });
};

// Fetch all variant types
export const useAllVariantTypes = () => {
  return useQuery({
    queryKey: ['variant-types'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('variant_types')
        .select('*, subcategories(name, category_id, categories(name))')
        .order('name');
      
      if (error) throw error;
      return data;
    },
  });
};

// Fetch variants for a product
export const useProductVariants = (productId: string | null) => {
  return useQuery({
    queryKey: ['product-variants', productId],
    queryFn: async () => {
      if (!productId) return [];
      
      const { data, error } = await supabase
        .from('product_variants')
        .select('*')
        .eq('product_id', productId)
        .order('sort_order', { ascending: true });
      
      if (error) throw error;
      return data;
    },
    enabled: !!productId,
  });
};

// Admin mutations for variant types
export const useCreateVariantType = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: TablesInsert<'variant_types'>) => {
      const { data: result, error } = await supabase
        .from('variant_types')
        .insert(data)
        .select()
        .single();
      
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['variant-types'] });
      queryClient.invalidateQueries({ queryKey: ['variant-type'] });
    },
  });
};

export const useUpdateVariantType = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, ...updates }: TablesUpdate<'variant_types'> & { id: string }) => {
      const { data, error } = await supabase
        .from('variant_types')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['variant-types'] });
      queryClient.invalidateQueries({ queryKey: ['variant-type'] });
    },
  });
};

export const useDeleteVariantType = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('variant_types')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['variant-types'] });
      queryClient.invalidateQueries({ queryKey: ['variant-type'] });
    },
  });
};

// Admin mutations for product variants
export const useCreateProductVariant = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: TablesInsert<'product_variants'>) => {
      const { data: result, error } = await supabase
        .from('product_variants')
        .insert(data)
        .select()
        .single();
      
      if (error) throw error;
      return result;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['product-variants', variables.product_id] });
    },
  });
};

export const useUpdateProductVariant = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, product_id, ...updates }: TablesUpdate<'product_variants'> & { id: string; product_id: string }) => {
      const { data, error } = await supabase
        .from('product_variants')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return { ...data, product_id };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['product-variants', data.product_id] });
    },
  });
};

export const useDeleteProductVariant = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, productId }: { id: string; productId: string }) => {
      const { error } = await supabase
        .from('product_variants')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
      return { productId };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['product-variants', data.productId] });
    },
  });
};

// Bulk update/create product variants
export const useSaveProductVariants = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ 
      productId, 
      variants 
    }: { 
      productId: string; 
      variants: Array<Omit<TablesInsert<'product_variants'>, 'product_id'> & { id?: string }>;
    }) => {
      // Delete existing variants for this product
      await supabase
        .from('product_variants')
        .delete()
        .eq('product_id', productId);
      
      // Insert new variants if any
      if (variants.length > 0) {
        const variantsToInsert = variants.map((v, index) => ({
          product_id: productId,
          name: v.name,
          price: v.price,
          stock_quantity: v.stock_quantity || 0,
          is_default: v.is_default || index === 0,
          sort_order: index,
        }));
        
        const { error } = await supabase
          .from('product_variants')
          .insert(variantsToInsert);
        
        if (error) throw error;
      }
      
      return { productId };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['product-variants', data.productId] });
    },
  });
};
