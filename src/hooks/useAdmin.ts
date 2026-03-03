import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Tables, TablesInsert, TablesUpdate } from '@/integrations/supabase/types';

type Product = Tables<'products'>;
type Order = Tables<'orders'>;
type Profile = Tables<'profiles'>;
type Category = Tables<'categories'>;
type Subcategory = Tables<'subcategories'>;

// Products
export const useAdminProducts = () => {
  return useQuery({
    queryKey: ['admin-products'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('products')
        .select('*, categories(name), subcategories(name)')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data;
    },
  });
};

export const useCreateProduct = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (product: TablesInsert<'products'>) => {
      const { data, error } = await supabase
        .from('products')
        .insert(product)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
};

export const useUpdateProduct = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, ...updates }: TablesUpdate<'products'> & { id: string }) => {
      const { data, error } = await supabase
        .from('products')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
};

export const useDeleteProduct = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
};

// Orders
export const useAdminOrders = () => {
  return useQuery({
    queryKey: ['admin-orders'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('orders')
        .select('*, order_items(*)')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data;
    },
  });
};

export const useUpdateOrderStatus = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ 
      id, 
      status, 
      payment_status,
      expected_delivery_date,
      delivery_snoozed_at,
      delivery_snooze_reason,
    }: { 
      id: string; 
      status?: string; 
      payment_status?: string;
      expected_delivery_date?: string | null;
      delivery_snoozed_at?: string | null;
      delivery_snooze_reason?: string | null;
    }) => {
      const updates: TablesUpdate<'orders'> = {};
      if (status !== undefined) updates.status = status as any;
      if (payment_status !== undefined) updates.payment_status = payment_status as any;
      if (expected_delivery_date !== undefined) updates.expected_delivery_date = expected_delivery_date;
      if (delivery_snoozed_at !== undefined) updates.delivery_snoozed_at = delivery_snoozed_at;
      if (delivery_snooze_reason !== undefined) updates.delivery_snooze_reason = delivery_snooze_reason;
      
      const { data, error } = await supabase
        .from('orders')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;

      // Send email notification for order status changes
      if (status) {
        try {
          console.log(`Sending order notification for order ${id} with status ${status}`);
          const { error: fnError } = await supabase.functions.invoke('send-order-notification', {
            body: { orderId: id, newStatus: status },
          });
          if (fnError) {
            console.error('Failed to send order notification:', fnError);
          }
        } catch (notificationError) {
          console.error('Error sending order notification:', notificationError);
        }
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
    },
  });
};

// Customers
export const useAdminCustomers = () => {
  return useQuery({
    queryKey: ['admin-customers'],
    queryFn: async () => {
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (profilesError) throw profilesError;

      // Get order counts and totals for each customer
      const customersWithStats = await Promise.all(
        (profiles || []).map(async (profile) => {
          const { data: orders, error: ordersError } = await supabase
            .from('orders')
            .select('total')
            .eq('user_id', profile.id);
          
          const orderCount = orders?.length || 0;
          const totalSpent = orders?.reduce((sum, order) => sum + Number(order.total), 0) || 0;
          
          return {
            ...profile,
            order_count: orderCount,
            total_spent: totalSpent,
          };
        })
      );
      
      return customersWithStats;
    },
  });
};

// Dashboard Stats
export const useDashboardStats = () => {
  return useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      // Get total revenue
      const { data: orders, error: ordersError } = await supabase
        .from('orders')
        .select('total, payment_status');
      
      if (ordersError) throw ordersError;
      
      const completedOrders = orders?.filter(o => o.payment_status === 'completed') || [];
      const totalRevenue = completedOrders.reduce((sum, order) => sum + Number(order.total), 0);
      
      // Get total orders
      const totalOrders = orders?.length || 0;
      
      // Get total customers
      const { count: customerCount, error: customerError } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true });
      
      if (customerError) throw customerError;
      
      // Get total products
      const { count: productCount, error: productError } = await supabase
        .from('products')
        .select('*', { count: 'exact', head: true });
      
      if (productError) throw productError;
      
      return {
        totalRevenue,
        totalOrders,
        totalCustomers: customerCount || 0,
        totalProducts: productCount || 0,
      };
    },
  });
};

// Categories
export const useAdminCategories = () => {
  return useQuery({
    queryKey: ['admin-categories'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('name');
      
      if (error) throw error;
      return data;
    },
  });
};

export const useAdminSubcategories = () => {
  return useQuery({
    queryKey: ['admin-subcategories'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('subcategories')
        .select('*, categories(name)')
        .order('name');
      
      if (error) throw error;
      return data;
    },
  });
};
