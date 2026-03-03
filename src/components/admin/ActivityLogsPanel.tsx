import { useState } from 'react';
import { useActivityLogs, ActivityType } from '@/hooks/useActivityLogs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { format } from 'date-fns';
import { downloadCSV } from '@/lib/csvExport';
import { 
  Activity, 
  LogIn, 
  LogOut, 
  ShoppingCart, 
  Package, 
  CreditCard, 
  CheckCircle,
  Edit,
  Plus,
  Trash,
  TrendingUp,
  Download,
} from 'lucide-react';

const ACTIVITY_ICONS: Record<ActivityType, React.ReactNode> = {
  user_login: <LogIn className="h-4 w-4" />,
  user_logout: <LogOut className="h-4 w-4" />,
  order_created: <ShoppingCart className="h-4 w-4" />,
  order_updated: <Edit className="h-4 w-4" />,
  order_confirmed: <CheckCircle className="h-4 w-4" />,
  order_status_changed: <Activity className="h-4 w-4" />,
  payment_status_changed: <CreditCard className="h-4 w-4" />,
  stock_added: <Plus className="h-4 w-4" />,
  stock_updated: <TrendingUp className="h-4 w-4" />,
  product_created: <Package className="h-4 w-4" />,
  product_updated: <Edit className="h-4 w-4" />,
  product_deleted: <Trash className="h-4 w-4" />,
};

const ACTIVITY_COLORS: Record<ActivityType, string> = {
  user_login: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  user_logout: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400',
  order_created: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  order_updated: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  order_confirmed: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  order_status_changed: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  payment_status_changed: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400',
  stock_added: 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400',
  stock_updated: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  product_created: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400',
  product_updated: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  product_deleted: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
};

const ACTIVITY_LABELS: Record<ActivityType, string> = {
  user_login: 'Login',
  user_logout: 'Logout',
  order_created: 'Order Created',
  order_updated: 'Order Updated',
  order_confirmed: 'Order Confirmed',
  order_status_changed: 'Status Changed',
  payment_status_changed: 'Payment Updated',
  stock_added: 'Stock Added',
  stock_updated: 'Stock Updated',
  product_created: 'Product Created',
  product_updated: 'Product Updated',
  product_deleted: 'Product Deleted',
};

const ENTITY_FILTERS = [
  { value: 'all', label: 'All Activities' },
  { value: 'auth', label: 'Authentication' },
  { value: 'order', label: 'Orders' },
  { value: 'product', label: 'Products & Stock' },
];

const ActivityLogsPanel = () => {
  const [entityFilter, setEntityFilter] = useState<string>('all');
  
  const { data: logs, isLoading } = useActivityLogs({
    entityType: entityFilter !== 'all' ? entityFilter : undefined,
    limit: 200,
  });

  const handleExportLogs = () => {
    if (!logs || logs.length === 0) return;
    const exportData = logs.map((log) => ({
      timestamp: format(new Date(log.created_at), 'yyyy-MM-dd HH:mm:ss'),
      activity_type: log.activity_type,
      description: log.description,
      entity_type: log.entity_type,
      entity_id: log.entity_id || '',
      user: log.profiles?.full_name || log.profiles?.email || '',
      metadata: JSON.stringify(log.metadata),
    }));
    downloadCSV(exportData, `activity-logs-${format(new Date(), 'yyyy-MM-dd')}`);
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Activity Logs
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-2">
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          Activity Logs
        </CardTitle>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={handleExportLogs} disabled={!logs || logs.length === 0}>
            <Download className="mr-1 h-4 w-4" /> Export CSV
          </Button>
          <Select value={entityFilter} onValueChange={setEntityFilter}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filter by type" />
            </SelectTrigger>
            <SelectContent>
              {ENTITY_FILTERS.map((filter) => (
                <SelectItem key={filter.value} value={filter.value}>
                  {filter.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[600px] pr-4">
          {logs && logs.length > 0 ? (
            <div className="space-y-3">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-start gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                >
                  <div className={`p-2 rounded-full ${ACTIVITY_COLORS[log.activity_type]}`}>
                    {ACTIVITY_ICONS[log.activity_type]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className="text-xs">
                        {ACTIVITY_LABELS[log.activity_type]}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {format(new Date(log.created_at), 'MMM d, yyyy h:mm a')}
                      </span>
                    </div>
                    <p className="text-sm mt-1 truncate">{log.description}</p>
                    {log.profiles && (
                      <p className="text-xs text-muted-foreground mt-1">
                        by {log.profiles.full_name || log.profiles.email}
                      </p>
                    )}
                    {log.metadata && Object.keys(log.metadata).length > 0 && (
                      <details className="mt-2">
                        <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground">
                          View details
                        </summary>
                        <pre className="text-xs bg-muted p-2 rounded mt-1 overflow-x-auto">
                          {JSON.stringify(log.metadata, null, 2)}
                        </pre>
                      </details>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
              <Activity className="h-12 w-12 mb-4 opacity-50" />
              <p>No activity logs found</p>
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
};

export default ActivityLogsPanel;
