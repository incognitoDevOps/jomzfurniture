import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Package, Truck, CheckCircle, MapPin, Calendar } from 'lucide-react';
import { motion } from 'framer-motion';
import Layout from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { formatPrice } from '@/lib/formatters';
import { format, formatDistanceToNow, isPast } from 'date-fns';
import { cn } from '@/lib/utils';

const statusSteps = [
  { key: 'pending', label: 'Order Placed', icon: Package },
  { key: 'confirmed', label: 'Confirmed', icon: CheckCircle },
  { key: 'processing', label: 'Processing', icon: Package },
  { key: 'shipped', label: 'Shipped', icon: Truck },
  { key: 'delivered', label: 'Delivered', icon: MapPin },
];

const TrackOrder = () => {
  const [searchParams] = useSearchParams();
  const [orderNumber, setOrderNumber] = useState('');
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  // Auto-search if order number is in URL
  useEffect(() => {
    const orderFromUrl = searchParams.get('order');
    if (orderFromUrl) {
      setOrderNumber(orderFromUrl);
      searchOrder(orderFromUrl);
    }
  }, [searchParams]);

  const searchOrder = async (searchNumber: string) => {
    if (!searchNumber.trim()) return;

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('*, order_items(*)')
        .eq('order_number', searchNumber.trim().toUpperCase())
        .single();

      if (error || !data) {
        toast({
          title: 'Order not found',
          description: 'Please check your order number and try again.',
          variant: 'destructive',
        });
        setOrder(null);
      } else {
        setOrder(data);
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to search for order.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    searchOrder(orderNumber);
  };

  const getCurrentStep = () => {
    if (!order) return -1;
    if (order.status === 'cancelled') return -1;
    return statusSteps.findIndex((s) => s.key === order.status);
  };

  const currentStep = getCurrentStep();

  return (
    <Layout>
      <div className="container mx-auto px-4 py-12 lg:py-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-2xl mx-auto"
        >
          <h1 className="text-3xl lg:text-4xl font-heading font-bold text-foreground text-center mb-4">
            Track Your Order
          </h1>
          <p className="text-muted-foreground text-center mb-8">
            Enter your order number to see the current status of your delivery
          </p>

          <form onSubmit={handleSearch} className="flex gap-2 mb-12">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                placeholder="Enter order number (e.g., ORD-20240101-1234)"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button type="submit" disabled={loading}>
              {loading ? 'Searching...' : 'Track'}
            </Button>
          </form>

          {order && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-card rounded-xl border border-border p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-6 border-b border-border">
                <div>
                  <p className="text-sm text-muted-foreground">Order Number</p>
                  <p className="font-semibold text-foreground">{order.order_number}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">Order Date</p>
                  <p className="font-semibold text-foreground">
                    {format(new Date(order.created_at), 'MMM dd, yyyy')}
                  </p>
                </div>
                {order.expected_delivery_date && order.status !== 'delivered' && order.status !== 'cancelled' && (
                  <div className="w-full sm:w-auto sm:text-right">
                    <p className="text-sm text-muted-foreground flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      Expected Delivery
                    </p>
                    <p className={cn(
                      "font-semibold",
                      isPast(new Date(order.expected_delivery_date)) 
                        ? "text-destructive" 
                        : "text-green-600"
                    )}>
                      {format(new Date(order.expected_delivery_date), 'MMM dd, yyyy')}
                      <span className="text-sm font-normal ml-1">
                        ({formatDistanceToNow(new Date(order.expected_delivery_date), { addSuffix: true })})
                      </span>
                    </p>
                  </div>
                )}
              </div>

              {order.status === 'cancelled' ? (
                <div className="bg-destructive/10 text-destructive rounded-lg p-4 mb-6">
                  <p className="font-medium">This order has been cancelled.</p>
                </div>
              ) : (
                <div className="mb-8">
                  <div className="relative">
                    <div className="absolute top-5 left-5 right-5 h-0.5 bg-border" />
                    <div
                      className="absolute top-5 left-5 h-0.5 bg-gold transition-all duration-500"
                      style={{
                        width: `${(currentStep / (statusSteps.length - 1)) * 100}%`,
                        maxWidth: 'calc(100% - 40px)',
                      }}
                    />
                    <div className="relative flex justify-between">
                      {statusSteps.map((step, index) => (
                        <div key={step.key} className="flex flex-col items-center">
                          <div
                            className={cn(
                              'w-10 h-10 rounded-full flex items-center justify-center transition-colors',
                              index <= currentStep
                                ? 'bg-gold text-accent-foreground'
                                : 'bg-muted text-muted-foreground'
                            )}
                          >
                            <step.icon className="h-5 w-5" />
                          </div>
                          <span
                            className={cn(
                              'text-xs mt-2 text-center',
                              index <= currentStep ? 'text-foreground font-medium' : 'text-muted-foreground'
                            )}
                          >
                            {step.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-4">
                <h3 className="font-heading font-semibold text-foreground">Order Details</h3>
                <div className="space-y-2">
                  {order.order_items?.map((item: any) => (
                    <div key={item.id} className="flex items-center gap-3 py-2">
                      {item.product_image && (
                        <img
                          src={item.product_image}
                          alt={item.product_name}
                          className="w-12 h-12 rounded-lg object-cover"
                        />
                      )}
                      <div className="flex-1">
                        <p className="font-medium text-foreground">{item.product_name}</p>
                        <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                      </div>
                      <p className="font-medium text-foreground">
                        {formatPrice(Number(item.price) * item.quantity)}
                      </p>
                    </div>
                  ))}
                </div>
                
                <div className="border-t border-border pt-4 mt-4">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>{formatPrice(Number(order.subtotal))}</span>
                  </div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-muted-foreground">Delivery</span>
                    <span>{formatPrice(Number(order.delivery_fee))}</span>
                  </div>
                  <div className="flex justify-between font-semibold">
                    <span>Total</span>
                    <span>{formatPrice(Number(order.total))}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </motion.div>
      </div>
    </Layout>
  );
};

export default TrackOrder;
