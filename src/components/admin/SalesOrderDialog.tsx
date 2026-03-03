import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useLogActivity } from '@/hooks/useActivityLogs';
import { useAdminProducts } from '@/hooks/useAdmin';
import { formatPrice } from '@/lib/formatters';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, Search, Loader2, ShoppingCart } from 'lucide-react';
import { addDays } from 'date-fns';
import { useQueryClient } from '@tanstack/react-query';
import { ScrollArea } from '@/components/ui/scroll-area';
import { z } from 'zod';

const customerSchema = z.object({
  firstName: z.string().min(2, 'First name required'),
  lastName: z.string().min(2, 'Last name required'),
  email: z.string().email('Invalid email'),
  phone: z.string().min(10, 'Valid phone required'),
  address: z.string().min(3, 'Address required'),
  city: z.string().min(2, 'City required'),
});

interface CartLine {
  productId: string;
  productName: string;
  productImage: string | null;
  price: number;
  quantity: number;
  variantId?: string;
  variantName?: string;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const SalesOrderDialog = ({ open, onOpenChange }: Props) => {
  const { user, userRole } = useAuth();
  const { toast } = useToast();
  const logActivity = useLogActivity();
  const queryClient = useQueryClient();
  const { data: products = [] } = useAdminProducts();

  const [step, setStep] = useState<'customer' | 'products' | 'review'>('customer');
  const [isProcessing, setIsProcessing] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState({
    firstName: '', lastName: '', email: '', phone: '', address: '', city: '', notes: '',
  });

  const [cartLines, setCartLines] = useState<CartLine[]>([]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: '' });
  };

  const filteredProducts = products.filter((p: any) =>
    p.name.toLowerCase().includes(productSearch.toLowerCase())
  );

  const addProduct = (product: any) => {
    const existing = cartLines.find((l) => l.productId === product.id);
    if (existing) {
      setCartLines(cartLines.map((l) =>
        l.productId === product.id ? { ...l, quantity: l.quantity + 1 } : l
      ));
    } else {
      setCartLines([...cartLines, {
        productId: product.id,
        productName: product.name,
        productImage: product.images?.[0] || null,
        price: Number(product.price),
        quantity: 1,
      }]);
    }
  };

  const updateLineQty = (productId: string, qty: number) => {
    if (qty <= 0) {
      setCartLines(cartLines.filter((l) => l.productId !== productId));
    } else {
      setCartLines(cartLines.map((l) => l.productId === productId ? { ...l, quantity: qty } : l));
    }
  };

  const removeLine = (productId: string) => {
    setCartLines(cartLines.filter((l) => l.productId !== productId));
  };

  const totalPrice = cartLines.reduce((s, l) => s + l.price * l.quantity, 0);

  const validateCustomer = () => {
    const result = customerSchema.safeParse(formData);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach((err) => {
        if (err.path[0]) fieldErrors[err.path[0] as string] = err.message;
      });
      setErrors(fieldErrors);
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (cartLines.length === 0) {
      toast({ title: 'Add at least one product', variant: 'destructive' });
      return;
    }
    setIsProcessing(true);
    try {
      const orderNumber = `ORD-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

      // Use the staff user's ID as the order creator, but record customer info
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          user_id: user!.id,
          full_name: `${formData.firstName} ${formData.lastName}`,
          email: formData.email,
          phone: formData.phone,
          address: formData.address,
          city: formData.city,
          notes: formData.notes || null,
          subtotal: totalPrice,
          delivery_fee: 0,
          total: totalPrice,
          payment_method: 'cash_on_delivery' as const,
          payment_status: 'pending' as const,
          status: 'pending' as const,
          order_number: orderNumber,
          expected_delivery_date: addDays(new Date(), 7).toISOString(),
          order_type: 'normal' as const,
          created_by_role: userRole || 'sales_person',
          salesperson_id: user!.id,
        } as any)
        .select()
        .single();

      if (orderError) throw orderError;

      const orderItems = cartLines.map((line) => ({
        order_id: order.id,
        product_id: line.productId,
        product_name: line.productName,
        product_image: line.productImage,
        price: line.price,
        quantity: line.quantity,
        variant_id: line.variantId || null,
        variant_name: line.variantName || null,
      }));

      const { error: itemsError } = await supabase.from('order_items').insert(orderItems);
      if (itemsError) throw itemsError;

      logActivity.mutate({
        activityType: 'order_created',
        entityType: 'order',
        entityId: order.id,
        description: `Order ${order.order_number} created by ${userRole} for ${formData.firstName} ${formData.lastName}`,
        metadata: {
          order_number: order.order_number,
          created_by_role: userRole,
          salesperson_id: user!.id,
          total: totalPrice,
          items_count: cartLines.length,
        },
      });

      // Send notification
      try {
        await supabase.functions.invoke('send-order-notification', {
          body: { orderId: order.id, newStatus: 'pending' },
        });
      } catch (e) {
        console.error('Notification error:', e);
      }

      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });

      toast({ title: 'Order created!', description: `Order ${order.order_number} placed successfully.` });
      resetForm();
      onOpenChange(false);
    } catch (error: any) {
      console.error('Sales order error:', error);
      toast({ title: 'Failed to create order', description: error.message, variant: 'destructive' });
    } finally {
      setIsProcessing(false);
    }
  };

  const resetForm = () => {
    setFormData({ firstName: '', lastName: '', email: '', phone: '', address: '', city: '', notes: '' });
    setCartLines([]);
    setStep('customer');
    setErrors({});
    setProductSearch('');
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) resetForm(); onOpenChange(v); }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" />
            Create Order for Customer
          </DialogTitle>
        </DialogHeader>

        {/* Step indicators */}
        <div className="flex items-center gap-2 mb-4">
          {(['customer', 'products', 'review'] as const).map((s, i) => (
            <button
              key={s}
              onClick={() => {
                if (s === 'customer') setStep(s);
                if (s === 'products' && validateCustomer()) setStep(s);
                if (s === 'review' && cartLines.length > 0) setStep(s);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                step === s ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-background/20 flex items-center justify-center text-[10px]">{i + 1}</span>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>

        <ScrollArea className="flex-1 pr-2">
          {/* Step 1: Customer Info */}
          {step === 'customer' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="s-firstName">First Name</Label>
                  <Input id="s-firstName" name="firstName" value={formData.firstName} onChange={handleInputChange} className="mt-1" />
                  {errors.firstName && <p className="text-xs text-destructive mt-1">{errors.firstName}</p>}
                </div>
                <div>
                  <Label htmlFor="s-lastName">Last Name</Label>
                  <Input id="s-lastName" name="lastName" value={formData.lastName} onChange={handleInputChange} className="mt-1" />
                  {errors.lastName && <p className="text-xs text-destructive mt-1">{errors.lastName}</p>}
                </div>
                <div>
                  <Label htmlFor="s-email">Email</Label>
                  <Input id="s-email" name="email" type="email" value={formData.email} onChange={handleInputChange} className="mt-1" />
                  {errors.email && <p className="text-xs text-destructive mt-1">{errors.email}</p>}
                </div>
                <div>
                  <Label htmlFor="s-phone">Phone</Label>
                  <Input id="s-phone" name="phone" type="tel" placeholder="+254 7XX XXX XXX" value={formData.phone} onChange={handleInputChange} className="mt-1" />
                  {errors.phone && <p className="text-xs text-destructive mt-1">{errors.phone}</p>}
                </div>
                <div className="col-span-2">
                  <Label htmlFor="s-address">Delivery Address</Label>
                  <Input id="s-address" name="address" value={formData.address} onChange={handleInputChange} className="mt-1" />
                  {errors.address && <p className="text-xs text-destructive mt-1">{errors.address}</p>}
                </div>
                <div>
                  <Label htmlFor="s-city">City</Label>
                  <Input id="s-city" name="city" value={formData.city} onChange={handleInputChange} className="mt-1" />
                  {errors.city && <p className="text-xs text-destructive mt-1">{errors.city}</p>}
                </div>
              </div>
              <div>
                <Label htmlFor="s-notes">Notes (optional)</Label>
                <Textarea id="s-notes" name="notes" value={formData.notes} onChange={handleInputChange} className="mt-1" rows={2} />
              </div>
              <div className="flex justify-end">
                <Button onClick={() => { if (validateCustomer()) setStep('products'); }}>
                  Next: Add Products
                </Button>
              </div>
            </div>
          )}

          {/* Step 2: Product Selection */}
          {step === 'products' && (
            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search products..."
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  className="pl-10"
                />
              </div>

              <div className="grid grid-cols-1 gap-2 max-h-[200px] overflow-y-auto">
                {filteredProducts.slice(0, 20).map((product: any) => (
                  <div key={product.id} className="flex items-center gap-3 p-2 rounded-lg border border-border hover:bg-muted/50 transition-colors">
                    <div className="w-10 h-10 rounded bg-muted overflow-hidden shrink-0">
                      {product.images?.[0] && <img src={product.images[0]} alt="" className="w-full h-full object-cover" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{product.name}</p>
                      <p className="text-xs text-muted-foreground">{formatPrice(Number(product.price))} · Stock: {product.stock_quantity}</p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => addProduct(product)}>
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>

              {cartLines.length > 0 && (
                <div className="border-t border-border pt-3 space-y-2">
                  <p className="text-sm font-medium">Cart ({cartLines.length} items)</p>
                  {cartLines.map((line) => (
                    <div key={line.productId} className="flex items-center gap-2 p-2 rounded bg-muted/50">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm truncate">{line.productName}</p>
                        <p className="text-xs text-muted-foreground">{formatPrice(line.price)} each</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => updateLineQty(line.productId, line.quantity - 1)}>-</Button>
                        <span className="w-8 text-center text-sm">{line.quantity}</span>
                        <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => updateLineQty(line.productId, line.quantity + 1)}>+</Button>
                      </div>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => removeLine(line.productId)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                  <div className="flex justify-between font-medium text-sm pt-1">
                    <span>Total</span>
                    <span>{formatPrice(totalPrice)}</span>
                  </div>
                </div>
              )}

              <div className="flex justify-between">
                <Button variant="outline" onClick={() => setStep('customer')}>Back</Button>
                <Button onClick={() => { if (cartLines.length > 0) setStep('review'); else toast({ title: 'Add products first', variant: 'destructive' }); }}>
                  Next: Review
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Review */}
          {step === 'review' && (
            <div className="space-y-4">
              <div className="bg-muted/50 rounded-lg p-4 space-y-2">
                <p className="text-sm font-medium">Customer</p>
                <p className="text-sm">{formData.firstName} {formData.lastName}</p>
                <p className="text-xs text-muted-foreground">{formData.email} · {formData.phone}</p>
                <p className="text-xs text-muted-foreground">{formData.address}, {formData.city}</p>
                {formData.notes && <p className="text-xs text-muted-foreground">Notes: {formData.notes}</p>}
              </div>

              <div className="bg-muted/50 rounded-lg p-4 space-y-2">
                <p className="text-sm font-medium">Items</p>
                {cartLines.map((line) => (
                  <div key={line.productId} className="flex justify-between text-sm">
                    <span>{line.productName} × {line.quantity}</span>
                    <span>{formatPrice(line.price * line.quantity)}</span>
                  </div>
                ))}
                <div className="border-t border-border pt-2 flex justify-between font-semibold">
                  <span>Total</span>
                  <span>{formatPrice(totalPrice)}</span>
                </div>
              </div>

              <div className="bg-muted/50 rounded-lg p-4">
                <p className="text-sm font-medium">Order Details</p>
                <div className="text-xs text-muted-foreground space-y-1 mt-1">
                  <p>Payment: Cash on Delivery</p>
                  <p>Created by: {userRole} ({user?.email})</p>
                </div>
              </div>

              <div className="flex justify-between">
                <Button variant="outline" onClick={() => setStep('products')}>Back</Button>
                <Button onClick={handleSubmit} disabled={isProcessing}>
                  {isProcessing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Place Order
                </Button>
              </div>
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

export default SalesOrderDialog;
