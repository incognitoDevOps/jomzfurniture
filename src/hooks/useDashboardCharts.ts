import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { format, eachDayOfInterval } from 'date-fns';

export const useRevenueOverTime = (from: Date, to: Date) => {
  return useQuery({
    queryKey: ['revenue-over-time', from.toISOString(), to.toISOString()],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('orders')
        .select('created_at, total, payment_status')
        .gte('created_at', from.toISOString())
        .lte('created_at', to.toISOString())
        .order('created_at', { ascending: true });

      if (error) throw error;

      const dayMap = new Map<string, number>();
      const interval = eachDayOfInterval({ start: from, end: to });
      interval.forEach((d) => dayMap.set(format(d, 'MMM dd'), 0));

      (data || []).forEach((order) => {
        if (order.payment_status === 'completed') {
          const key = format(new Date(order.created_at), 'MMM dd');
          dayMap.set(key, (dayMap.get(key) || 0) + Number(order.total));
        }
      });

      return Array.from(dayMap.entries()).map(([date, revenue]) => ({ date, revenue }));
    },
  });
};

export const useOrdersByStatus = (from?: Date, to?: Date) => {
  return useQuery({
    queryKey: ['orders-by-status', from?.toISOString(), to?.toISOString()],
    queryFn: async () => {
      let query = supabase.from('orders').select('status');
      if (from) query = query.gte('created_at', from.toISOString());
      if (to) query = query.lte('created_at', to.toISOString());

      const { data, error } = await query;
      if (error) throw error;

      const counts: Record<string, number> = {};
      (data || []).forEach((o) => { counts[o.status] = (counts[o.status] || 0) + 1; });

      const statusColors: Record<string, string> = {
        pending: 'hsl(45, 90%, 55%)',
        confirmed: 'hsl(220, 70%, 55%)',
        processing: 'hsl(210, 70%, 55%)',
        shipped: 'hsl(280, 60%, 55%)',
        delivered: 'hsl(150, 60%, 45%)',
        cancelled: 'hsl(0, 72%, 50%)',
      };

      return Object.entries(counts).map(([status, count]) => ({
        name: status.charAt(0).toUpperCase() + status.slice(1),
        value: count,
        fill: statusColors[status] || 'hsl(0, 0%, 60%)',
      }));
    },
  });
};

export const usePaymentMethodsBreakdown = (from?: Date, to?: Date) => {
  return useQuery({
    queryKey: ['payment-methods-breakdown', from?.toISOString(), to?.toISOString()],
    queryFn: async () => {
      let query = supabase.from('orders').select('payment_method, total');
      if (from) query = query.gte('created_at', from.toISOString());
      if (to) query = query.lte('created_at', to.toISOString());

      const { data, error } = await query;
      if (error) throw error;

      const methods: Record<string, { count: number; revenue: number }> = {};
      (data || []).forEach((o) => {
        const method = o.payment_method;
        if (!methods[method]) methods[method] = { count: 0, revenue: 0 };
        methods[method].count += 1;
        methods[method].revenue += Number(o.total);
      });

      const labels: Record<string, string> = { mpesa: 'M-Pesa', cash_on_delivery: 'Cash on Delivery', pesapal: 'PesaPal' };

      return Object.entries(methods).map(([method, stats]) => ({
        method: labels[method] || method,
        orders: stats.count,
        revenue: stats.revenue,
      }));
    },
  });
};

export const useOrdersOverTime = (from: Date, to: Date) => {
  return useQuery({
    queryKey: ['orders-over-time', from.toISOString(), to.toISOString()],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('orders')
        .select('created_at')
        .gte('created_at', from.toISOString())
        .lte('created_at', to.toISOString());

      if (error) throw error;

      const dayMap = new Map<string, number>();
      const interval = eachDayOfInterval({ start: from, end: to });
      interval.forEach((d) => dayMap.set(format(d, 'MMM dd'), 0));

      (data || []).forEach((order) => {
        const key = format(new Date(order.created_at), 'MMM dd');
        dayMap.set(key, (dayMap.get(key) || 0) + 1);
      });

      return Array.from(dayMap.entries()).map(([date, orders]) => ({ date, orders }));
    },
  });
};

export const useTopProducts = (limit = 5, from?: Date, to?: Date) => {
  return useQuery({
    queryKey: ['top-products', limit, from?.toISOString(), to?.toISOString()],
    queryFn: async () => {
      // We need to join with orders to filter by date, so query order_items via orders
      let query = supabase.from('order_items').select('product_name, quantity, price, order_id');

      const { data, error } = await query;
      if (error) throw error;

      // If date filtering needed, get order IDs in range
      let validOrderIds: Set<string> | null = null;
      if (from || to) {
        let orderQuery = supabase.from('orders').select('id');
        if (from) orderQuery = orderQuery.gte('created_at', from.toISOString());
        if (to) orderQuery = orderQuery.lte('created_at', to.toISOString());
        const { data: orderData } = await orderQuery;
        validOrderIds = new Set((orderData || []).map((o) => o.id));
      }

      const products: Record<string, { quantity: number; revenue: number }> = {};
      (data || []).forEach((item) => {
        if (validOrderIds && !validOrderIds.has(item.order_id)) return;
        if (!products[item.product_name]) products[item.product_name] = { quantity: 0, revenue: 0 };
        products[item.product_name].quantity += item.quantity;
        products[item.product_name].revenue += Number(item.price) * item.quantity;
      });

      return Object.entries(products)
        .map(([name, stats]) => ({
          name: name.length > 20 ? name.slice(0, 20) + '…' : name,
          quantity: stats.quantity,
          revenue: stats.revenue,
        }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, limit);
    },
  });
};

export const useCustomerAnalytics = (from: Date, to: Date) => {
  return useQuery({
    queryKey: ['customer-analytics', from.toISOString(), to.toISOString()],
    queryFn: async () => {
      // Get new customer signups (from profiles table)
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('created_at')
        .gte('created_at', from.toISOString())
        .lte('created_at', to.toISOString());

      if (profilesError) throw profilesError;

      // Get orders in range to count unique ordering customers per day
      const { data: orders, error: ordersError } = await supabase
        .from('orders')
        .select('created_at, user_id')
        .gte('created_at', from.toISOString())
        .lte('created_at', to.toISOString());

      if (ordersError) throw ordersError;

      const interval = eachDayOfInterval({ start: from, end: to });
      const newCustMap = new Map<string, number>();
      const orderCustMap = new Map<string, Set<string>>();

      interval.forEach((d) => {
        const key = format(d, 'MMM dd');
        newCustMap.set(key, 0);
        orderCustMap.set(key, new Set());
      });

      (profiles || []).forEach((p) => {
        const key = format(new Date(p.created_at), 'MMM dd');
        newCustMap.set(key, (newCustMap.get(key) || 0) + 1);
      });

      (orders || []).forEach((o) => {
        const key = format(new Date(o.created_at), 'MMM dd');
        const set = orderCustMap.get(key);
        if (set) set.add(o.user_id);
      });

      return Array.from(newCustMap.entries()).map(([date]) => ({
        date,
        newCustomers: newCustMap.get(date) || 0,
        orderingCustomers: orderCustMap.get(date)?.size || 0,
      }));
    },
  });
};
