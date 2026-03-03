import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Activity,
  LogIn,
  ShoppingCart,
  Package,
  CreditCard,
  TrendingUp,
  Clock,
} from 'lucide-react';
import { format, subDays } from 'date-fns';

interface ActivityCount {
  activity_type: string;
  count: number;
}

const ACTIVITY_META: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
  user_login: { label: 'Logins', icon: <LogIn className="h-4 w-4" />, color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' },
  order_created: { label: 'Orders Created', icon: <ShoppingCart className="h-4 w-4" />, color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
  order_confirmed: { label: 'Orders Confirmed', icon: <ShoppingCart className="h-4 w-4" />, color: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400' },
  order_status_changed: { label: 'Status Changes', icon: <Activity className="h-4 w-4" />, color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' },
  payment_status_changed: { label: 'Payments Updated', icon: <CreditCard className="h-4 w-4" />, color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' },
  stock_updated: { label: 'Stock Changes', icon: <TrendingUp className="h-4 w-4" />, color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' },
  product_created: { label: 'Products Added', icon: <Package className="h-4 w-4" />, color: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400' },
  product_updated: { label: 'Products Updated', icon: <Package className="h-4 w-4" />, color: 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400' },
};

const useRecentActivitySummary = () => {
  return useQuery({
    queryKey: ['activity-summary'],
    queryFn: async () => {
      const sevenDaysAgo = subDays(new Date(), 7).toISOString();

      // Get counts by activity type for last 7 days
      const { data, error } = await supabase
        .from('activity_logs')
        .select('activity_type')
        .gte('created_at', sevenDaysAgo);

      if (error) throw error;

      // Aggregate counts manually
      const counts: Record<string, number> = {};
      (data || []).forEach((log) => {
        counts[log.activity_type] = (counts[log.activity_type] || 0) + 1;
      });

      // Get most recent 5 activities
      const { data: recent, error: recentError } = await supabase
        .from('activity_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(5);

      if (recentError) throw recentError;

      return {
        counts: Object.entries(counts)
          .map(([activity_type, count]) => ({ activity_type, count }))
          .sort((a, b) => b.count - a.count),
        totalActivities: data?.length || 0,
        recentActivities: recent || [],
      };
    },
  });
};

const ActivitySummaryWidget = () => {
  const { data, isLoading } = useRecentActivitySummary();

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Activity className="h-5 w-5" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <Activity className="h-5 w-5" />
            Activity Summary
          </CardTitle>
          <Badge variant="outline" className="text-xs">
            <Clock className="h-3 w-3 mr-1" />
            Last 7 days
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Total count */}
        <div className="text-center py-2 bg-muted/50 rounded-lg">
          <p className="text-2xl font-bold text-foreground">{data?.totalActivities || 0}</p>
          <p className="text-xs text-muted-foreground">Total Activities</p>
        </div>

        {/* Counts by type */}
        <div className="grid grid-cols-2 gap-2">
          {data?.counts.slice(0, 6).map(({ activity_type, count }) => {
            const meta = ACTIVITY_META[activity_type];
            if (!meta) return null;
            return (
              <div
                key={activity_type}
                className={`flex items-center gap-2 p-2 rounded-lg ${meta.color}`}
              >
                {meta.icon}
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{count}</p>
                  <p className="text-xs truncate">{meta.label}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Recent activity feed */}
        {data?.recentActivities && data.recentActivities.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-border">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Latest
            </p>
            {data.recentActivities.map((log) => (
              <div key={log.id} className="flex items-start gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs text-foreground truncate">{log.description}</p>
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(log.created_at), 'MMM d, h:mm a')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ActivitySummaryWidget;
