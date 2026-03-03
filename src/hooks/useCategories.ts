import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';

export type Category = Tables<'categories'>;
export type Subcategory = Tables<'subcategories'>;

export interface CategoryWithSubcategories extends Category {
  subcategories: Subcategory[];
}

export const useCategories = () => {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('name');
      
      if (error) throw error;
      return data as Category[];
    },
  });
};

export const useCategoriesWithSubcategories = () => {
  return useQuery({
    queryKey: ['categories-with-subcategories'],
    queryFn: async () => {
      const { data: categories, error: catError } = await supabase
        .from('categories')
        .select('*')
        .order('name');
      
      if (catError) throw catError;

      const { data: subcategories, error: subError } = await supabase
        .from('subcategories')
        .select('*')
        .order('name');
      
      if (subError) throw subError;

      const categoriesWithSubs = categories.map(category => ({
        ...category,
        subcategories: subcategories.filter(sub => sub.category_id === category.id),
      }));

      return categoriesWithSubs as CategoryWithSubcategories[];
    },
  });
};

export const useCategoryBySlug = (slug: string) => {
  return useQuery({
    queryKey: ['category', slug],
    queryFn: async () => {
      const { data: category, error: catError } = await supabase
        .from('categories')
        .select('*')
        .eq('slug', slug)
        .maybeSingle();
      
      if (catError) throw catError;
      if (!category) return null;

      const { data: subcategories, error: subError } = await supabase
        .from('subcategories')
        .select('*')
        .eq('category_id', category.id)
        .order('name');
      
      if (subError) throw subError;

      return {
        ...category,
        subcategories: subcategories || [],
      } as CategoryWithSubcategories;
    },
    enabled: !!slug,
  });
};

export const useSubcategoryBySlug = (categorySlug: string, subcategorySlug: string) => {
  return useQuery({
    queryKey: ['subcategory', categorySlug, subcategorySlug],
    queryFn: async () => {
      const { data: category, error: catError } = await supabase
        .from('categories')
        .select('*')
        .eq('slug', categorySlug)
        .maybeSingle();
      
      if (catError) throw catError;
      if (!category) return null;

      const { data: subcategory, error: subError } = await supabase
        .from('subcategories')
        .select('*')
        .eq('category_id', category.id)
        .eq('slug', subcategorySlug)
        .maybeSingle();
      
      if (subError) throw subError;

      return subcategory as Subcategory | null;
    },
    enabled: !!categorySlug && !!subcategorySlug,
  });
};
