import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useUpdateOrderStatus } from '@/hooks/useAdmin';
import { useToast } from '@/hooks/use-toast';
import { formatPrice } from '@/lib/formatters';
import { Tables } from '@/integrations/supabase/types';
import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { DeliveryUrgencyBadge } from './DeliveryUrgencyBadge';
import { BellOff, Calendar } from 'lucide-react';

type OrderItem = Tables<'order_items'>;
type Order = Tables<'orders'> & {
  order_items: OrderItem[];
  expected_delivery_date?: string | null;
  delivery_snoozed_at?: string | null;
  delivery_snooze_reason?: string | null;
};

interface OrderDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: Order | null;
}

const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'] as const;
const PAYMENT_STATUSES = ['pending', 'completed', 'failed', 'refunded'] as const;

type OrderStatus = typeof ORDER_STATUSES[number];
type PaymentStatus = typeof PAYMENT_STATUSES[number];

const OrderDetailDialog = ({ open, onOpenChange, order }: OrderDetailDialogProps) => {
  const updateStatus = useUpdateOrderStatus();
  const { toast } = useToast();
  const [orderStatus, setOrderStatus] = useState<OrderStatus>('pending');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('pending');
  const [showSnoozeForm, setShowSnoozeForm] = useState(false);
  const [snoozeReason, setSnoozeReason] = useState('');

  // Reset state when order changes
  useEffect(() => {
    if (order) {
      setOrderStatus((order.status as OrderStatus) || 'pending');
      setPaymentStatus((order.payment_status as PaymentStatus) || 'pending');
      setShowSnoozeForm(false);
      setSnoozeReason('');
    }
  }, [order]);

  if (!order) return null;

  const handleUpdateStatus = async () => {
    try {
      await updateStatus.mutateAsync({
        id: order.id,
        status: orderStatus,
        payment_status: paymentStatus,
      });
      toast({ title: 'Order updated successfully' });
      onOpenChange(false);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleSnooze = async () => {
    if (!snoozeReason.trim()) {
      toast({ title: 'Please enter a reason', variant: 'destructive' });
      return;
    }
    try {
      await updateStatus.mutateAsync({
        id: order.id,
        delivery_snoozed_at: new Date().toISOString(),
        delivery_snooze_reason: snoozeReason,
      });
      toast({ title: 'Reminder snoozed for 1 hour' });
      setShowSnoozeForm(false);
      setSnoozeReason('');
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-700',
      confirmed: 'bg-blue-100 text-blue-700',
      processing: 'bg-purple-100 text-purple-700',
      shipped: 'bg-indigo-100 text-indigo-700',
      delivered: 'bg-green-100 text-green-700',
      cancelled: 'bg-red-100 text-red-700',
      completed: 'bg-green-100 text-green-700',
      failed: 'bg-red-100 text-red-700',
      refunded: 'bg-gray-100 text-gray-700',
    };
    return colors[status] || 'bg-gray-100 text-gray-700';
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Order #{order.order_number}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Order Info */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Order Date</p>
              <p className="font-medium">{format(new Date(order.created_at), 'PPP p')}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Payment Method</p>
              <p className="font-medium capitalize">{order.payment_method.replace('_', ' ')}</p>
            </div>
          </div>

          {/* Customer Info */}
          <div className="border-t pt-4">
            <h3 className="font-semibold mb-3">Customer Information</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Name</p>
                <p className="font-medium">{order.full_name}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Email</p>
                <p className="font-medium">{order.email}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Phone</p>
                <p className="font-medium">{order.phone}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Address</p>
                <p className="font-medium">{order.address}, {order.city}</p>
              </div>
            </div>
            {order.notes && (
              <div className="mt-2">
                <p className="text-muted-foreground">Notes</p>
                <p className="font-medium">{order.notes}</p>
              </div>
            )}
          </div>

          {/* Order Items */}
          <div className="border-t pt-4">
            <h3 className="font-semibold mb-3">Order Items</h3>
            <div className="space-y-3">
              {order.order_items.map((item) => (
                <div key={item.id} className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                  {item.product_image && (
                    <img
                      src={item.product_image}
                      alt={item.product_name}
                      className="w-12 h-12 object-cover rounded"
                    />
                  )}
                  <div className="flex-1">
                    <p className="font-medium">{item.product_name}</p>
                    {item.variant_name && (
                      <p className="text-sm text-muted-foreground">Variant: {item.variant_name}</p>
                    )}
                    {item.color && (
                      <p className="text-sm text-muted-foreground">Color: {item.color}</p>
                    )}
                    <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                  </div>
                  <p className="font-medium">{formatPrice(Number(item.price) * item.quantity)}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Order Totals */}
          <div className="border-t pt-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{formatPrice(Number(order.subtotal))}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Delivery</span>
              <span>{Number(order.delivery_fee) === 0 ? 'Free' : formatPrice(Number(order.delivery_fee))}</span>
            </div>
            <div className="flex justify-between font-semibold text-lg pt-2 border-t">
              <span>Total</span>
              <span>{formatPrice(Number(order.total))}</span>
            </div>
          </div>

          {/* Expected Delivery & Urgency */}
          <div className="border-t pt-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold">Delivery Deadline</h3>
              <DeliveryUrgencyBadge 
                expectedDate={order.expected_delivery_date || null} 
                status={order.status} 
              />
            </div>
            {order.expected_delivery_date && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
                <Calendar className="h-4 w-4" />
                <span>Expected by: {format(new Date(order.expected_delivery_date), 'PPP')}</span>
              </div>
            )}
            {order.expected_delivery_date && order.status !== 'delivered' && order.status !== 'cancelled' && (
              <div className="space-y-2">
                {!showSnoozeForm ? (
                  <Button 
                    variant="outline" 
                    onClick={() => setShowSnoozeForm(true)}
                    className="gap-2"
                  >
                    <BellOff className="h-4 w-4" />
                    Snooze Reminder
                  </Button>
                ) : (
                  <div className="space-y-2">
                    <Textarea
                      placeholder="Why is this order delayed?"
                      value={snoozeReason}
                      onChange={(e) => setSnoozeReason(e.target.value)}
                      className="text-sm"
                    />
                    <div className="flex gap-2">
                      <Button size="sm" onClick={handleSnooze}>Snooze 1hr</Button>
                      <Button size="sm" variant="ghost" onClick={() => setShowSnoozeForm(false)}>Cancel</Button>
                    </div>
                  </div>
                )}
              </div>
            )}
            {order.delivery_snooze_reason && (
              <p className="text-sm text-muted-foreground mt-2">
                Last snooze reason: {order.delivery_snooze_reason}
              </p>
            )}
          </div>

          {/* Status Update */}
          <div className="border-t pt-4">
            <h3 className="font-semibold mb-3">Update Status</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Order Status</Label>
                <Select value={orderStatus} onValueChange={(v) => setOrderStatus(v as OrderStatus)}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ORDER_STATUSES.map((status) => (
                      <SelectItem key={status} value={status}>
                        <Badge className={getStatusColor(status)}>{status}</Badge>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Payment Status</Label>
                <Select value={paymentStatus} onValueChange={(v) => setPaymentStatus(v as PaymentStatus)}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_STATUSES.map((status) => (
                      <SelectItem key={status} value={status}>
                        <Badge className={getStatusColor(status)}>{status}</Badge>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
            <Button onClick={handleUpdateStatus} disabled={updateStatus.isPending}>
              Update Order
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default OrderDetailDialog;
