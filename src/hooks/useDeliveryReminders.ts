import { useEffect, useCallback, useRef } from 'react';
import { useAdminOrders } from '@/hooks/useAdmin';
import { differenceInMilliseconds, isPast, formatDistanceToNow } from 'date-fns';
import { useToast } from '@/hooks/use-toast';

interface OrderWithDeadline {
  id: string;
  order_number: string;
  full_name: string;
  expected_delivery_date: string | null;
  status: string;
  delivery_snoozed_at: string | null;
}

type ReminderLevel = '80%' | '50%' | '20%' | 'overdue';

export const useDeliveryReminders = (enabled: boolean = true) => {
  const { data: orders = [] } = useAdminOrders();
  const { toast } = useToast();
  const notifiedRef = useRef<Set<string>>(new Set());
  const permissionGrantedRef = useRef(false);

  // Request notification permission
  useEffect(() => {
    if (!enabled || typeof Notification === 'undefined') return;
    
    if (Notification.permission === 'granted') {
      permissionGrantedRef.current = true;
    } else if (Notification.permission !== 'denied') {
      Notification.requestPermission().then((permission) => {
        permissionGrantedRef.current = permission === 'granted';
      });
    }
  }, [enabled]);

  const calculateRemainingPercent = useCallback((order: OrderWithDeadline): number | null => {
    if (!order.expected_delivery_date || order.status === 'delivered' || order.status === 'cancelled') {
      return null;
    }

    const now = new Date();
    const deadline = new Date(order.expected_delivery_date);
    const created = new Date(); // Approximate - we'll use order date from full orders

    if (isPast(deadline)) {
      return 0; // Overdue
    }

    // Calculate based on total time from now to deadline
    const totalMs = differenceInMilliseconds(deadline, now);
    const dayMs = 24 * 60 * 60 * 1000;
    const estimatedTotalDays = 7; // Default estimate
    const estimatedTotalMs = estimatedTotalDays * dayMs;
    
    const percent = (totalMs / estimatedTotalMs) * 100;
    return Math.max(0, Math.min(100, percent));
  }, []);

  const getReminderLevel = useCallback((percent: number | null): ReminderLevel | null => {
    if (percent === null) return null;
    if (percent === 0) return 'overdue';
    if (percent <= 20) return '20%';
    if (percent <= 50) return '50%';
    if (percent <= 80) return '80%';
    return null;
  }, []);

  const showNotification = useCallback((order: OrderWithDeadline, level: ReminderLevel) => {
    const notificationId = `${order.id}-${level}`;
    
    // Don't notify if already notified for this level
    if (notifiedRef.current.has(notificationId)) return;
    
    // Check if snoozed recently (within 1 hour)
    if (order.delivery_snoozed_at) {
      const snoozedAt = new Date(order.delivery_snoozed_at);
      const hourAgo = new Date(Date.now() - 60 * 60 * 1000);
      if (snoozedAt > hourAgo) return;
    }

    notifiedRef.current.add(notificationId);

    const titles: Record<ReminderLevel, string> = {
      '80%': `⏰ Order ${order.order_number} - 80% time remaining`,
      '50%': `⚠️ Order ${order.order_number} - 50% time remaining`,
      '20%': `🔴 Order ${order.order_number} - 20% time remaining!`,
      'overdue': `🚨 OVERDUE: Order ${order.order_number}`,
    };

    const body = `Customer: ${order.full_name}\nDeadline: ${order.expected_delivery_date ? formatDistanceToNow(new Date(order.expected_delivery_date), { addSuffix: true }) : 'Not set'}`;

    // Show toast
    toast({
      title: titles[level],
      description: body,
      variant: level === 'overdue' || level === '20%' ? 'destructive' : 'default',
    });

    // Show browser notification if permitted
    if (permissionGrantedRef.current && typeof Notification !== 'undefined') {
      new Notification(titles[level], {
        body,
        icon: '/favicon.ico',
        tag: notificationId,
        requireInteraction: level === 'overdue',
      });
    }
  }, [toast]);

  // Check orders periodically
  useEffect(() => {
    if (!enabled) return;

    const checkDeadlines = () => {
      (orders as OrderWithDeadline[]).forEach((order) => {
        if (!order.expected_delivery_date) return;
        if (order.status === 'delivered' || order.status === 'cancelled') return;

        const percent = calculateRemainingPercent(order);
        const level = getReminderLevel(percent);
        
        if (level) {
          showNotification(order, level);
        }
      });
    };

    // Initial check
    checkDeadlines();

    // Check every 5 minutes
    const interval = setInterval(checkDeadlines, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, [enabled, orders, calculateRemainingPercent, getReminderLevel, showNotification]);

  return {
    requestPermission: () => {
      if (typeof Notification !== 'undefined' && Notification.permission !== 'granted') {
        Notification.requestPermission();
      }
    },
  };
};

export const getDeliveryUrgency = (expectedDate: string | null, status: string): {
  level: 'safe' | 'warning' | 'danger' | 'overdue' | null;
  percentRemaining: number | null;
  label: string;
} => {
  if (!expectedDate || status === 'delivered' || status === 'cancelled') {
    return { level: null, percentRemaining: null, label: '' };
  }

  const now = new Date();
  const deadline = new Date(expectedDate);
  
  if (isPast(deadline)) {
    return { level: 'overdue', percentRemaining: 0, label: 'OVERDUE' };
  }

  const totalMs = differenceInMilliseconds(deadline, now);
  const dayMs = 24 * 60 * 60 * 1000;
  const daysRemaining = totalMs / dayMs;

  // Estimate based on typical 7-day delivery
  const percent = Math.min(100, (daysRemaining / 7) * 100);

  if (percent <= 20) {
    return { level: 'danger', percentRemaining: percent, label: `${Math.ceil(daysRemaining)}d left` };
  }
  if (percent <= 50) {
    return { level: 'warning', percentRemaining: percent, label: `${Math.ceil(daysRemaining)}d left` };
  }
  return { level: 'safe', percentRemaining: percent, label: `${Math.ceil(daysRemaining)}d left` };
};
