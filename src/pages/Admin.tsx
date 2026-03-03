import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  LayoutDashboard, 
  Package, 
  ShoppingCart, 
  Users, 
  Settings,
  DollarSign,
  ArrowUpRight,
  Plus,
  Search,
  MoreHorizontal,
  Eye,
  Edit,
  Trash2,
  Menu,
  X,
  Home,
  LogOut,
  FolderTree,
  AlertTriangle,
  Bell,
  Layers,
  Activity,
  Download,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';
import { useAuth, type AppRole } from '@/contexts/AuthContext';
import RolePermissionsPanel from '@/components/admin/RolePermissionsPanel';
import { useSettings } from '@/contexts/SettingsContext';
import { useToast } from '@/hooks/use-toast';
import { formatPrice } from '@/lib/formatters';
import { 
  useAdminProducts, 
  useAdminOrders, 
  useAdminCustomers,
  useDashboardStats,
  useDeleteProduct
} from '@/hooks/useAdmin';
import ProductDialog from '@/components/admin/ProductDialog';
import OrderDetailDialog from '@/components/admin/OrderDetailDialog';
import SettingsPanel from '@/components/admin/SettingsPanel';
import CategoriesPanel from '@/components/admin/CategoriesPanel';
import VariantTypesPanel from '@/components/admin/VariantTypesPanel';
import UsersPanel from '@/components/admin/UsersPanel';
import { DeliveryUrgencyBadge } from '@/components/admin/DeliveryUrgencyBadge';
import ActivityLogsPanel from '@/components/admin/ActivityLogsPanel';
import ActivitySummaryWidget from '@/components/admin/ActivitySummaryWidget';
import RevenueChart from '@/components/admin/charts/RevenueChart';
import OrderStatusChart from '@/components/admin/charts/OrderStatusChart';
import PaymentMethodsChart from '@/components/admin/charts/PaymentMethodsChart';
import OrdersOverTimeChart from '@/components/admin/charts/OrdersOverTimeChart';
import TopProductsChart from '@/components/admin/charts/TopProductsChart';
import CustomerAnalyticsChart from '@/components/admin/charts/CustomerAnalyticsChart';
import DashboardDateRangePicker, { type DateRange } from '@/components/admin/DashboardDateRangePicker';
import SalesOrderDialog from '@/components/admin/SalesOrderDialog';
import { downloadCSV } from '@/lib/csvExport';
import { useDeliveryReminders } from '@/hooks/useDeliveryReminders';
import { useRealtimeOrders } from '@/hooks/useRealtimeOrders';
import { format, subDays, startOfDay, endOfDay } from 'date-fns';
import { Tables } from '@/integrations/supabase/types';

type TabType = 'dashboard' | 'products' | 'categories' | 'variants' | 'orders' | 'customers' | 'users' | 'activity' | 'settings';

type Product = Tables<'products'> & {
  categories?: { name: string } | null;
  subcategories?: { name: string } | null;
};

type OrderItem = Tables<'order_items'>;
type Order = Tables<'orders'> & {
  order_items: OrderItem[];
  expected_delivery_date?: string | null;
  delivery_snoozed_at?: string | null;
  delivery_snooze_reason?: string | null;
  order_type?: 'normal' | 'preorder';
};

// All sidebar items with their permission section mapping
const ALL_SIDEBAR_ITEMS: { id: TabType; label: string; icon: any; section: string }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, section: 'dashboard' },
  { id: 'products', label: 'Products', icon: Package, section: 'products' },
  { id: 'categories', label: 'Categories', icon: FolderTree, section: 'categories' },
  { id: 'variants', label: 'Variant Types', icon: Layers, section: 'variants' },
  { id: 'orders', label: 'Orders', icon: ShoppingCart, section: 'orders' },
  { id: 'customers', label: 'Customers', icon: Users, section: 'users' },
  { id: 'users', label: 'User Management', icon: Users, section: 'users' },
  { id: 'activity', label: 'Activity Logs', icon: Activity, section: 'activity_logs' },
  { id: 'settings', label: 'Settings', icon: Settings, section: 'settings' },
];

const Admin = () => {
  const navigate = useNavigate();
  const { user, isAdmin, isStaff, userRole, can, isLoading, signOut } = useAuth();
  const { toast } = useToast();
  
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [orderDialogOpen, setOrderDialogOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [deleteProductId, setDeleteProductId] = useState<string | null>(null);
  const [salesOrderDialogOpen, setSalesOrderDialogOpen] = useState(false);
  const [dashboardDateRange, setDashboardDateRange] = useState<DateRange>({
    from: startOfDay(subDays(new Date(), 30)),
    to: endOfDay(new Date()),
  });

  const { data: products = [], isLoading: productsLoading } = useAdminProducts();
  const { data: orders = [], isLoading: ordersLoading } = useAdminOrders();
  const { data: customers = [], isLoading: customersLoading } = useAdminCustomers();
  const { data: stats, isLoading: statsLoading } = useDashboardStats();
  const deleteProduct = useDeleteProduct();
  
  // Enable delivery reminder notifications
  const { requestPermission } = useDeliveryReminders(isAdmin);

  // Enable real-time order notifications
  useRealtimeOrders();

  // Filter sidebar items based on dynamic permissions
  const sidebarItems = ALL_SIDEBAR_ITEMS.filter(item => can(item.section, 'read'));

  useEffect(() => {
    if (!isLoading && (!user || !isStaff)) {
      toast({
        title: 'Access Denied',
        description: 'You must be a staff member to access this page.',
        variant: 'destructive',
      });
      navigate('/auth');
    }
  }, [user, isStaff, isLoading, navigate, toast]);

  const filteredProducts = (products as Product[]).filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleDeleteProduct = async () => {
    if (!deleteProductId) return;
    try {
      await deleteProduct.mutateAsync(deleteProductId);
      toast({ title: 'Product deleted successfully' });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
    setDeleteProductId(null);
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { class: string; label: string }> = {
      delivered: { class: 'bg-green-100 text-green-700', label: 'Delivered' },
      processing: { class: 'bg-blue-100 text-blue-700', label: 'Processing' },
      pending: { class: 'bg-yellow-100 text-yellow-700', label: 'Pending' },
      shipped: { class: 'bg-purple-100 text-purple-700', label: 'Shipped' },
      confirmed: { class: 'bg-indigo-100 text-indigo-700', label: 'Confirmed' },
      cancelled: { class: 'bg-red-100 text-red-700', label: 'Cancelled' },
    };
    const variant = variants[status] || variants.pending;
    return <Badge className={variant.class}>{variant.label}</Badge>;
  };

  const getPaymentBadge = (status: string) => {
    const variants: Record<string, { class: string; label: string }> = {
      completed: { class: 'bg-green-100 text-green-700', label: 'Completed' },
      pending: { class: 'bg-yellow-100 text-yellow-700', label: 'Pending' },
      failed: { class: 'bg-red-100 text-red-700', label: 'Failed' },
      refunded: { class: 'bg-gray-100 text-gray-700', label: 'Refunded' },
    };
    const variant = variants[status] || variants.pending;
    return <Badge className={variant.class}>{variant.label}</Badge>;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user || !isStaff) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-foreground/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed left-0 top-0 bottom-0 w-64 bg-foreground text-background z-50 transform transition-transform duration-300 lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="p-6">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-heading font-bold">
              Admin Panel
            </h1>
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden text-background"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
          <p className="text-background/60 text-sm mt-1">Morara Home Furniture</p>
        </div>

        <nav className="px-4">
          {sidebarItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                setSidebarOpen(false);
              }}
              className={cn(
                'w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors mb-1',
                activeTab === item.id
                  ? 'bg-primary text-primary-foreground'
                  : 'text-background/70 hover:bg-background/10 hover:text-background'
              )}
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="absolute bottom-4 left-4 right-4 space-y-2">
          <Button asChild variant="outline" className="w-full bg-background text-foreground hover:bg-background/90">
            <Link to="/">
              <Home className="mr-2 h-4 w-4" />
              Back to Store
            </Link>
          </Button>
          <Button variant="ghost" className="w-full text-background hover:text-background hover:bg-background/10" onClick={handleLogout}>
            <LogOut className="mr-2 h-4 w-4" />
            Logout
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="lg:ml-64 min-h-screen">
        {/* Header */}
        <header className="sticky top-0 z-30 bg-background border-b border-border px-4 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu className="h-5 w-5" />
              </Button>
              <h2 className="text-xl font-heading font-semibold text-foreground capitalize">
                {activeTab}
              </h2>
            </div>
            <div className="flex items-center gap-4">
              <Button 
                variant="outline" 
                size="icon"
                onClick={requestPermission}
                title="Enable browser notifications for delivery reminders"
              >
                <Bell className="h-4 w-4" />
              </Button>
              <div className="hidden md:flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-sm font-medium">
                  {user.email?.charAt(0).toUpperCase()}
                </div>
                <span className="text-sm font-medium text-foreground capitalize">
                  {userRole?.replace('_', ' ') || 'Staff'}
                </span>
              </div>
            </div>
          </div>
        </header>

        <div className="p-4 lg:p-8">
          {/* Dashboard Tab */}
          {activeTab === 'dashboard' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              {/* Stats */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6 mb-8">
                <div className="bg-card rounded-xl border border-border p-4 lg:p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-10 h-10 rounded-lg bg-gold/10 flex items-center justify-center">
                      <DollarSign className="h-5 w-5 text-gold" />
                    </div>
                    <span className="flex items-center text-sm text-green-600">
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="text-2xl lg:text-3xl font-bold text-foreground">
                    {statsLoading ? '...' : formatPrice(stats?.totalRevenue || 0)}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">Total Revenue</p>
                </div>

                <div className="bg-card rounded-xl border border-border p-4 lg:p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                      <ShoppingCart className="h-5 w-5 text-blue-600" />
                    </div>
                  </div>
                  <p className="text-2xl lg:text-3xl font-bold text-foreground">
                    {statsLoading ? '...' : stats?.totalOrders || 0}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">Total Orders</p>
                </div>

                <div className="bg-card rounded-xl border border-border p-4 lg:p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                      <Users className="h-5 w-5 text-green-600" />
                    </div>
                  </div>
                  <p className="text-2xl lg:text-3xl font-bold text-foreground">
                    {statsLoading ? '...' : stats?.totalCustomers || 0}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">Customers</p>
                </div>

                <div className="bg-card rounded-xl border border-border p-4 lg:p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
                      <Package className="h-5 w-5 text-purple-600" />
                    </div>
                  </div>
                  <p className="text-2xl lg:text-3xl font-bold text-foreground">
                    {statsLoading ? '...' : stats?.totalProducts || 0}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">Products</p>
                </div>
              </div>

              {/* Date Range Picker + Export */}
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <DashboardDateRangePicker dateRange={dashboardDateRange} onDateRangeChange={setDashboardDateRange} />
                <div className="flex gap-2">
                  {can('orders', 'create') && (
                    <Button size="sm" onClick={() => setSalesOrderDialogOpen(true)}>
                      <Plus className="mr-1 h-4 w-4" /> New Order
                    </Button>
                  )}
                  {isAdmin && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const exportData = (orders as Order[]).map((o) => ({
                          order_number: o.order_number,
                          customer: o.full_name,
                          email: o.email,
                          phone: o.phone,
                          total: o.total,
                          status: o.status,
                          payment_status: o.payment_status,
                          payment_method: o.payment_method,
                          created_at: format(new Date(o.created_at), 'yyyy-MM-dd HH:mm'),
                        }));
                        downloadCSV(exportData, `orders-export-${format(new Date(), 'yyyy-MM-dd')}`);
                      }}
                    >
                      <Download className="mr-1 h-4 w-4" /> Export Orders
                    </Button>
                  )}
                </div>
              </div>

              {/* Charts Row 1: Revenue Trend + Order Status */}
              <div className="grid lg:grid-cols-3 gap-6 mb-6">
                <div className="lg:col-span-2">
                  <RevenueChart dateRange={dashboardDateRange} />
                </div>
                <div>
                  <OrderStatusChart dateRange={dashboardDateRange} />
                </div>
              </div>

              {/* Charts Row 2: Daily Orders + Payment Methods */}
              <div className="grid lg:grid-cols-2 gap-6 mb-6">
                <OrdersOverTimeChart dateRange={dashboardDateRange} />
                <PaymentMethodsChart dateRange={dashboardDateRange} />
              </div>

              {/* Charts Row 3: Top Products + Customer Analytics */}
              <div className="grid lg:grid-cols-2 gap-6 mb-6">
                <TopProductsChart dateRange={dashboardDateRange} />
                <CustomerAnalyticsChart dateRange={dashboardDateRange} />
              </div>

              {/* Activity Summary */}
              <div className="grid lg:grid-cols-1 gap-6 mb-8">
                <ActivitySummaryWidget />
              </div>

              {/* Recent Orders Table */}
              <div className="bg-card rounded-xl border border-border">
                <div className="p-4 lg:p-6 border-b border-border">
                  <h3 className="text-lg font-heading font-semibold text-foreground">
                    Recent Orders
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Order ID</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead>Total</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Date</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {ordersLoading ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-8">
                            Loading...
                          </TableCell>
                        </TableRow>
                      ) : orders.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                            No orders yet
                          </TableCell>
                        </TableRow>
                      ) : (
                        (orders as Order[]).slice(0, 5).map((order) => (
                          <TableRow key={order.id}>
                            <TableCell className="font-medium">{order.order_number}</TableCell>
                            <TableCell>{order.full_name}</TableCell>
                            <TableCell>{formatPrice(Number(order.total))}</TableCell>
                            <TableCell>{getStatusBadge(order.status)}</TableCell>
                            <TableCell className="text-muted-foreground">
                              {format(new Date(order.created_at), 'MMM dd, yyyy')}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </motion.div>
          )}

          {/* Products Tab */}
          {activeTab === 'products' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search products..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
                {can('products', 'create') && (
                  <Button onClick={() => {
                    setEditingProduct(null);
                    setProductDialogOpen(true);
                  }}>
                    <Plus className="mr-2 h-4 w-4" /> Add Product
                  </Button>
                )}
              </div>

              <div className="bg-card rounded-xl border border-border overflow-hidden">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Product</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Price</TableHead>
                        <TableHead>Stock</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="w-[50px]"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {productsLoading ? (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center py-8">
                            Loading...
                          </TableCell>
                        </TableRow>
                      ) : filteredProducts.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                            No products found
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredProducts.map((product) => (
                          <TableRow key={product.id}>
                            <TableCell>
                              <div className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded-lg overflow-hidden bg-muted">
                                  {product.images?.[0] && (
                                    <img
                                      src={product.images[0]}
                                      alt={product.name}
                                      className="w-full h-full object-cover"
                                    />
                                  )}
                                </div>
                                <div>
                                  <p className="font-medium text-foreground line-clamp-1">
                                    {product.name}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    {product.slug}
                                  </p>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              {product.categories?.name || 'N/A'}
                            </TableCell>
                            <TableCell className="font-medium">
                              {formatPrice(Number(product.price))}
                            </TableCell>
                            <TableCell>{product.stock_quantity}</TableCell>
                            <TableCell>
                              <Badge
                                className={
                                  product.is_active
                                    ? 'bg-green-100 text-green-700'
                                    : 'bg-red-100 text-red-700'
                                }
                              >
                                {product.is_active ? 'Active' : 'Inactive'}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon">
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  {can('products', 'edit') && (
                                    <DropdownMenuItem onClick={() => {
                                      setEditingProduct(product);
                                      setProductDialogOpen(true);
                                    }}>
                                      <Edit className="mr-2 h-4 w-4" /> Edit
                                    </DropdownMenuItem>
                                  )}
                                  {can('products', 'delete') && (
                                    <DropdownMenuItem 
                                      className="text-destructive"
                                      onClick={() => setDeleteProductId(product.id)}
                                    >
                                      <Trash2 className="mr-2 h-4 w-4" /> Delete
                                    </DropdownMenuItem>
                                  )}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </motion.div>
          )}

          {/* Orders Tab */}
          {activeTab === 'orders' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="mb-6">
                <div className="relative max-w-md">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search orders by ID, customer name, or email..."
                    value={orderSearchQuery}
                    onChange={(e) => setOrderSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <Tabs defaultValue="all" className="w-full">
                <TabsList className="mb-4">
                  <TabsTrigger value="all">All Orders</TabsTrigger>
                  <TabsTrigger value="preorders" className="flex items-center gap-2">
                    <Package className="h-4 w-4" />
                    Pre-Orders
                    {(orders as Order[]).filter(o => (o as any).order_type === 'preorder').length > 0 && (
                      <Badge variant="secondary" className="ml-1 h-5 px-1.5 bg-orange-100 text-orange-700">
                        {(orders as Order[]).filter(o => (o as any).order_type === 'preorder').length}
                      </Badge>
                    )}
                  </TabsTrigger>
                  <TabsTrigger value="failed" className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4" />
                    Failed Transactions
                    {(orders as Order[]).filter(o => o.payment_status === 'failed').length > 0 && (
                      <Badge variant="destructive" className="ml-1 h-5 px-1.5">
                        {(orders as Order[]).filter(o => o.payment_status === 'failed').length}
                      </Badge>
                    )}
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="all">
                  <div className="bg-card rounded-xl border border-border overflow-hidden">
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Order ID</TableHead>
                            <TableHead>Customer</TableHead>
                            <TableHead>Total</TableHead>
                            <TableHead>Order Status</TableHead>
                            <TableHead>Payment</TableHead>
                            <TableHead>Deadline</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead className="w-[50px]"></TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {ordersLoading ? (
                            <TableRow>
                              <TableCell colSpan={9} className="text-center py-8">
                                Loading...
                              </TableCell>
                            </TableRow>
                          ) : orders.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                                No orders yet
                              </TableCell>
                            </TableRow>
                          ) : (
                            (orders as Order[])
                              .filter((order) => 
                                orderSearchQuery === '' ||
                                order.order_number.toLowerCase().includes(orderSearchQuery.toLowerCase()) ||
                                order.full_name.toLowerCase().includes(orderSearchQuery.toLowerCase()) ||
                                order.email.toLowerCase().includes(orderSearchQuery.toLowerCase())
                              )
                              .map((order) => (
                              <TableRow key={order.id}>
                                <TableCell className="font-medium">
                                  <div className="flex items-center gap-2">
                                    {order.order_number}
                                    {(order as any).order_type === 'preorder' && (
                                      <Badge className="bg-orange-100 text-orange-700 hover:bg-orange-100">
                                        Pre-Order
                                      </Badge>
                                    )}
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <div>
                                    <p className="font-medium">{order.full_name}</p>
                                    <p className="text-xs text-muted-foreground">{order.email}</p>
                                  </div>
                                </TableCell>
                                <TableCell>{formatPrice(Number(order.total))}</TableCell>
                                <TableCell>{getStatusBadge(order.status)}</TableCell>
                                <TableCell>{getPaymentBadge(order.payment_status)}</TableCell>
                                <TableCell>
                                  <DeliveryUrgencyBadge 
                                    expectedDate={order.expected_delivery_date || null} 
                                    status={order.status} 
                                  />
                                </TableCell>
                                <TableCell className="text-muted-foreground">
                                  {format(new Date(order.created_at), 'MMM dd, yyyy')}
                                </TableCell>
                                <TableCell>
                                  <Button 
                                    variant="ghost" 
                                    size="icon"
                                    onClick={() => {
                                      setSelectedOrder(order);
                                      setOrderDialogOpen(true);
                                    }}
                                  >
                                    <Eye className="h-4 w-4" />
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="preorders">
                  <div className="bg-card rounded-xl border border-border overflow-hidden">
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Order ID</TableHead>
                            <TableHead>Customer</TableHead>
                            <TableHead>Phone</TableHead>
                            <TableHead>Total</TableHead>
                            <TableHead>Order Status</TableHead>
                            <TableHead>Payment</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead className="w-[50px]"></TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {ordersLoading ? (
                            <TableRow>
                              <TableCell colSpan={8} className="text-center py-8">
                                Loading...
                              </TableCell>
                            </TableRow>
                          ) : (orders as Order[]).filter(o => (o as any).order_type === 'preorder').length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                                No pre-orders yet
                              </TableCell>
                            </TableRow>
                          ) : (
                            (orders as Order[])
                              .filter((order) => (order as any).order_type === 'preorder')
                              .filter((order) => 
                                orderSearchQuery === '' ||
                                order.order_number.toLowerCase().includes(orderSearchQuery.toLowerCase()) ||
                                order.full_name.toLowerCase().includes(orderSearchQuery.toLowerCase()) ||
                                order.email.toLowerCase().includes(orderSearchQuery.toLowerCase())
                              )
                              .map((order) => (
                              <TableRow key={order.id} className="bg-orange-50/50">
                                <TableCell className="font-medium">
                                  <div className="flex items-center gap-2">
                                    {order.order_number}
                                    <Badge className="bg-orange-100 text-orange-700 hover:bg-orange-100">
                                      Pre-Order
                                    </Badge>
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <div>
                                    <p className="font-medium">{order.full_name}</p>
                                    <p className="text-xs text-muted-foreground">{order.email}</p>
                                  </div>
                                </TableCell>
                                <TableCell className="font-medium">{order.phone}</TableCell>
                                <TableCell>{formatPrice(Number(order.total))}</TableCell>
                                <TableCell>{getStatusBadge(order.status)}</TableCell>
                                <TableCell>{getPaymentBadge(order.payment_status)}</TableCell>
                                <TableCell className="text-muted-foreground">
                                  {format(new Date(order.created_at), 'MMM dd, yyyy HH:mm')}
                                </TableCell>
                                <TableCell>
                                  <Button 
                                    variant="ghost" 
                                    size="icon"
                                    onClick={() => {
                                      setSelectedOrder(order);
                                      setOrderDialogOpen(true);
                                    }}
                                  >
                                    <Eye className="h-4 w-4" />
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="failed">
                  <div className="bg-card rounded-xl border border-border overflow-hidden">
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Order ID</TableHead>
                            <TableHead>Customer</TableHead>
                            <TableHead>Phone</TableHead>
                            <TableHead>Total</TableHead>
                            <TableHead>Payment Method</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead className="w-[50px]"></TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {ordersLoading ? (
                            <TableRow>
                              <TableCell colSpan={7} className="text-center py-8">
                                Loading...
                              </TableCell>
                            </TableRow>
                          ) : (orders as Order[]).filter(o => o.payment_status === 'failed').length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                                No failed transactions
                              </TableCell>
                            </TableRow>
                          ) : (
                            (orders as Order[])
                              .filter((order) => order.payment_status === 'failed')
                              .filter((order) => 
                                orderSearchQuery === '' ||
                                order.order_number.toLowerCase().includes(orderSearchQuery.toLowerCase()) ||
                                order.full_name.toLowerCase().includes(orderSearchQuery.toLowerCase()) ||
                                order.email.toLowerCase().includes(orderSearchQuery.toLowerCase())
                              )
                              .map((order) => (
                              <TableRow key={order.id}>
                                <TableCell className="font-medium">{order.order_number}</TableCell>
                                <TableCell>
                                  <div>
                                    <p className="font-medium">{order.full_name}</p>
                                    <p className="text-xs text-muted-foreground">{order.email}</p>
                                  </div>
                                </TableCell>
                                <TableCell className="font-medium">{order.phone}</TableCell>
                                <TableCell>{formatPrice(Number(order.total))}</TableCell>
                                <TableCell>
                                  <Badge variant="outline">
                                    {order.payment_method === 'pesapal' || order.payment_method === 'mpesa' ? 'Pesapal' : 'Cash on Delivery'}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-muted-foreground">
                                  {format(new Date(order.created_at), 'MMM dd, yyyy HH:mm')}
                                </TableCell>
                                <TableCell>
                                  <Button 
                                    variant="ghost" 
                                    size="icon"
                                    onClick={() => {
                                      setSelectedOrder(order);
                                      setOrderDialogOpen(true);
                                    }}
                                  >
                                    <Eye className="h-4 w-4" />
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </motion.div>
          )}

          {/* Customers Tab */}
          {activeTab === 'customers' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="bg-card rounded-xl border border-border overflow-hidden">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Customer</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Phone</TableHead>
                        <TableHead>Orders</TableHead>
                        <TableHead>Total Spent</TableHead>
                        <TableHead>Joined</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {customersLoading ? (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center py-8">
                            Loading...
                          </TableCell>
                        </TableRow>
                      ) : customers.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                            No customers yet
                          </TableCell>
                        </TableRow>
                      ) : (
                        customers.map((customer) => (
                          <TableRow key={customer.id}>
                            <TableCell>
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-medium">
                                  {(customer.full_name || customer.email).charAt(0).toUpperCase()}
                                </div>
                                <span className="font-medium text-foreground">
                                  {customer.full_name || 'No name'}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {customer.email}
                            </TableCell>
                            <TableCell>{customer.phone || 'N/A'}</TableCell>
                            <TableCell>{customer.order_count}</TableCell>
                            <TableCell className="font-medium">
                              {formatPrice(customer.total_spent)}
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {format(new Date(customer.created_at), 'MMM dd, yyyy')}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </motion.div>
          )}

          {/* Categories Tab */}
          {activeTab === 'categories' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <CategoriesPanel />
            </motion.div>
          )}

          {/* Variant Types Tab */}
          {activeTab === 'variants' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <VariantTypesPanel />
            </motion.div>
          )}

          {/* Users Tab */}
          {activeTab === 'users' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-8"
            >
              <UsersPanel />
              {can('users', 'edit') && <RolePermissionsPanel />}
            </motion.div>
          )}

          {/* Activity Logs Tab */}
          {activeTab === 'activity' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <ActivityLogsPanel />
            </motion.div>
          )}

          {/* Settings Tab */}
          {activeTab === 'settings' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <SettingsPanel />
            </motion.div>
          )}
        </div>
      </main>

      {/* Dialogs */}
      <ProductDialog
        open={productDialogOpen}
        onOpenChange={setProductDialogOpen}
        product={editingProduct}
      />

      <SalesOrderDialog
        open={salesOrderDialogOpen}
        onOpenChange={setSalesOrderDialogOpen}
      />

      <OrderDetailDialog
        open={orderDialogOpen}
        onOpenChange={setOrderDialogOpen}
        order={selectedOrder}
      />

      <AlertDialog open={!!deleteProductId} onOpenChange={() => setDeleteProductId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Product</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this product? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteProduct} className="bg-destructive text-destructive-foreground">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Admin;
