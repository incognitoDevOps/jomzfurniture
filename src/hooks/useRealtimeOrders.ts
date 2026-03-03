import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { formatPrice } from '@/lib/formatters';

export const useRealtimeOrders = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  useEffect(() => {
    const channel = supabase
      .channel('admin-orders-realtime')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'orders',
        },
        (payload) => {
          const newOrder = payload.new as any;

          // Show toast notification
          toast({
            title: '🛒 New Order Received!',
            description: `Order ${newOrder.order_number} from ${newOrder.full_name} — ${formatPrice(Number(newOrder.total))}`,
          });

          // Play notification sound
          try {
            const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdH2JkYuAd3N3goqRjYB1bnR/ipORiX52dXmEjZGLf3Zzd4OLkIuAdXJ2gYqRjYF3c3aBipKNgHZydoGKko2Ad3J2gIqSjYB2cnaBipKNgHdydoGKko2AdnJ2gYqSjYB3cnaBipKNgHZydoGKko2Ad3J2gYqSjYB2cnaBipKNgA==');
            audio.volume = 0.3;
            audio.play().catch(() => {});
          } catch {}

          // Show browser notification
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            new Notification('New Order Received!', {
              body: `${newOrder.order_number} — ${newOrder.full_name} — ${formatPrice(Number(newOrder.total))}`,
              icon: '/favicon.ico',
              tag: `order-${newOrder.id}`,
            });
          }

          // Invalidate queries to refresh data
          queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
          queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
          queryClient.invalidateQueries({ queryKey: ['dashboard-revenue'] });
          queryClient.invalidateQueries({ queryKey: ['dashboard-order-status'] });
          queryClient.invalidateQueries({ queryKey: ['dashboard-orders-over-time'] });
          queryClient.invalidateQueries({ queryKey: ['dashboard-payment-methods'] });
          queryClient.invalidateQueries({ queryKey: ['dashboard-top-products'] });
          queryClient.invalidateQueries({ queryKey: ['dashboard-customer-analytics'] });
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
        },
        (payload) => {
          const updated = payload.new as any;
          const old = payload.old as any;

          // Notify on status changes
          if (old.status !== updated.status) {
            toast({
              title: `📦 Order ${updated.order_number} Updated`,
              description: `Status changed to ${updated.status}`,
            });
          }

          // Notify on payment changes
          if (old.payment_status !== updated.payment_status) {
            toast({
              title: `💳 Payment Update — ${updated.order_number}`,
              description: `Payment ${updated.payment_status}`,
              variant: updated.payment_status === 'completed' ? 'default' : 'destructive',
            });
          }

          queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
          queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient, toast]);
};
