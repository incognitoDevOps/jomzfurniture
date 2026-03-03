import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle, CreditCard, Truck, ArrowRight, Loader2, Phone, Package } from 'lucide-react';
import Layout from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { formatPrice } from '@/lib/formatters';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useLogActivity } from '@/hooks/useActivityLogs';
import { z } from 'zod';
import { Link } from 'react-router-dom';
import { addDays } from 'date-fns';

const checkoutSchema = z.object({
  firstName: z.string().min(2, 'First name is required'),
  lastName: z.string().min(2, 'Last name is required'),
  email: z.string().email('Invalid email address'),
  phone: z.string().min(10, 'Valid phone number is required'),
  address: z.string().min(5, 'Delivery location is required'),
  city: z.string().min(2, 'City is required'),
});

const Checkout = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { items, totalPrice, clearCart, isPreorder, setIsPreorder } = useCart();
  const { user, isLoading: authLoading, userRole } = useAuth();
  const { toast } = useToast();
  const logActivity = useLogActivity();
  
  const [paymentMethod, setPaymentMethod] = useState<'pesapal' | 'cash_on_delivery'>('pesapal');
  const [isProcessing, setIsProcessing] = useState(false);
  const [orderComplete, setOrderComplete] = useState(false);
  const [orderNumber, setOrderNumber] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    notes: '',
  });

  // Check for payment callback
  useEffect(() => {
    const orderTrackingId = searchParams.get('OrderTrackingId');
    const orderMerchantReference = searchParams.get('OrderMerchantReference');
    
    if (orderTrackingId) {
      // Payment completed, show success
      setOrderComplete(true);
      setOrderNumber(orderMerchantReference || orderTrackingId);
      clearCart();
    }
  }, [searchParams, clearCart]);

  // Load profile data if user is logged in
  useEffect(() => {
    if (user) {
      setFormData(prev => ({
        ...prev,
        email: user.email || '',
      }));
      
      const fetchProfile = async () => {
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();
        
        if (data) {
          const [firstName, ...lastNameParts] = (data.full_name || '').split(' ');
          setFormData(prev => ({
            ...prev,
            firstName: firstName || '',
            lastName: lastNameParts.join(' ') || '',
            phone: data.phone || '',
            address: data.address || '',
            city: data.city || '',
          }));
        }
      };
      fetchProfile();
    }
  }, [user]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: '' });
  };

  // VAT at 3%
  const vat = totalPrice * 0.03;
  // No delivery fee - sales team will contact customer
  const grandTotal = totalPrice + vat;

  // Calculate expected delivery date (7 days from now by default)
  const getExpectedDeliveryDate = () => {
    return addDays(new Date(), 7).toISOString();
  };

  // Generate unique order number
  const generateOrderNumber = () => {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `ORD-${timestamp}-${random}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const result = checkoutSchema.safeParse(formData);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach((err) => {
        if (err.path[0]) {
          fieldErrors[err.path[0] as string] = err.message;
        }
      });
      setErrors(fieldErrors);
      return;
    }

    setIsProcessing(true);

    try {
      // Use authenticated user ID if available, otherwise generate a guest ID
      const userId = user?.id || crypto.randomUUID();
      
      // Create order with expected delivery date set automatically
      const orderNumber = generateOrderNumber();
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          user_id: userId,
          full_name: `${formData.firstName} ${formData.lastName}`,
          email: formData.email,
          phone: formData.phone,
          address: formData.address,
          city: formData.city,
          notes: formData.notes || null,
          subtotal: totalPrice,
          delivery_fee: 0,
          total: grandTotal,
          payment_method: paymentMethod === 'pesapal' ? 'pesapal' : 'cash_on_delivery',
          payment_status: 'pending',
          status: 'pending',
          order_number: orderNumber,
          expected_delivery_date: getExpectedDeliveryDate(),
          order_type: isPreorder ? 'preorder' : 'normal',
          created_by_role: userRole && userRole !== 'customer' ? userRole : 'customer',
        } as any)
        .select()
        .single();

      if (orderError) throw orderError;

      // Create order items with variant info
      const orderItems = items.map(item => ({
        order_id: order.id,
        product_id: item.product.id,
        product_name: item.product.name,
        product_image: item.product.images?.[0] || null,
        price: item.selectedVariant?.price || item.product.price,
        quantity: item.quantity,
        color: item.selectedColor || null,
        variant_id: item.selectedVariant?.id || null,
        variant_name: item.selectedVariant?.name || null,
      }));

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItems);

      if (itemsError) throw itemsError;

      // Log order creation with creator role
      const creatorRole = userRole && userRole !== 'customer' ? userRole : 'customer';
      try {
        logActivity.mutate({
          activityType: 'order_created',
          entityType: 'order',
          entityId: order.id,
          description: `Order ${order.order_number} created by ${creatorRole} (${formData.firstName} ${formData.lastName})`,
          metadata: {
            order_number: order.order_number,
            created_by_role: creatorRole,
            total: grandTotal,
            items_count: items.length,
            payment_method: paymentMethod,
            order_type: isPreorder ? 'preorder' : 'normal',
          },
        });
      } catch (logError) {
        console.error('Failed to log order creation:', logError);
      }

      if (paymentMethod === 'pesapal') {
        const callbackUrl = `${window.location.origin}/checkout`;

        let pesapalData: any = null;

        try {
          const { data, error } = await supabase.functions.invoke('pesapal-submit-order', {
            body: {
              orderId: order.id,
              amount: grandTotal,
              currency: 'KES',
              description: `Order payment for ${items.length} item(s)`,
              callbackUrl,
              customerName: `${formData.firstName} ${formData.lastName}`,
              customerEmail: formData.email,
              customerPhone: formData.phone,
            },
          });

          if (error) throw error;
          pesapalData = data;
        } catch (err: any) {
          console.error('Pesapal error:', err);

          const rawMessage = typeof err?.message === 'string' ? err.message : '';
          const msg = rawMessage.toLowerCase();
          const exceedsLimit =
            msg.includes('amount exceeds limit') ||
            msg.includes('amount_exceeds_default_limit') ||
            msg.includes('exceeds_default_limit');

          toast({
            title: 'Payment could not be started',
            description: exceedsLimit
              ? 'This amount exceeds the payment-provider limit for your account. Please contact support to raise the limit, or choose Cash on Delivery.'
              : 'Failed to initiate payment. Your order has been saved—please try again.',
            variant: 'destructive',
          });

          return;
        }

        if (pesapalData?.redirect_url) {
          toast({
            title: 'Redirecting to Payment',
            description: "You'll be redirected to complete your payment securely.",
          });

          window.location.href = pesapalData.redirect_url;
          return;
        }

        toast({
          title: 'Payment Error',
          description: 'Failed to initiate payment. Your order has been saved—please try again.',
          variant: 'destructive',
        });

        return;
      } else {
        // Cash on delivery - complete order
        const { data: updatedOrder } = await supabase
          .from('orders')
          .select('order_number')
          .eq('id', order.id)
          .single();

        // Send order confirmation email
        try {
          await supabase.functions.invoke('send-order-notification', {
            body: { orderId: order.id, newStatus: 'pending' },
          });
          console.log('Order confirmation email sent');
        } catch (emailError) {
          console.error('Failed to send order confirmation email:', emailError);
        }

        setOrderNumber(updatedOrder?.order_number || orderNumber);
        setOrderComplete(true);
        clearCart();
      }
    } catch (error: unknown) {
      console.error('Checkout error:', error);
      const message = error instanceof Error ? error.message : 'An error occurred during checkout.';
      toast({
        title: 'Checkout failed',
        description: message,
        variant: 'destructive',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  if (authLoading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-24 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  if (items.length === 0 && !orderComplete) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-24 text-center">
          <h1 className="text-2xl font-heading font-bold text-foreground mb-4">
            Your cart is empty
          </h1>
          <p className="text-muted-foreground mb-6">Add some products to checkout.</p>
          <Button asChild>
            <Link to="/">Continue Shopping</Link>
          </Button>
        </div>
      </Layout>
    );
  }

  if (orderComplete) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-24">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-lg mx-auto text-center"
          >
            <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-green-100 flex items-center justify-center">
              {isPreorder ? (
                <Package className="h-10 w-10 text-orange-600" />
              ) : (
                <CheckCircle className="h-10 w-10 text-green-600" />
              )}
            </div>
            <h1 className="text-3xl font-heading font-bold text-foreground mb-3">
              {isPreorder ? 'Pre-Order Placed Successfully!' : 'Thank You for Shopping with Us!'}
            </h1>
            <p className="text-muted-foreground mb-2">
              Your {isPreorder ? 'pre-order' : 'order'} reference is:
            </p>
            <p className="text-xl font-bold text-primary mb-6">{orderNumber}</p>
            
            {isPreorder && (
              <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 mb-6 text-left">
                <p className="font-medium text-orange-800">This is a Pre-Order</p>
                <p className="text-sm text-orange-700 mt-1">
                  The item you ordered is currently out of stock. We will contact you once it becomes available.
                </p>
              </div>
            )}
            
            <div className="bg-muted/50 rounded-xl p-6 mb-8 text-left">
              <div className="flex items-start gap-3 mb-4">
                <Phone className="h-5 w-5 text-primary mt-1" />
                <div>
                  <p className="font-medium text-foreground">What happens next?</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Our sales team will contact you shortly to confirm your delivery location and arrange the best delivery time for you.
                  </p>
                </div>
              </div>
            </div>

            {!user && (
              <div className="bg-primary/5 border border-primary/20 rounded-xl p-6 mb-8">
                <p className="font-medium text-foreground mb-2">
                  Create an account for faster checkout next time
                </p>
                <p className="text-sm text-muted-foreground mb-4">
                  Track orders, save addresses, and enjoy a personalized experience.
                </p>
                <Button asChild variant="outline">
                  <Link to="/auth">Create Account</Link>
                </Button>
              </div>
            )}

            <Button asChild size="lg">
              <Link to="/">Continue Shopping</Link>
            </Button>
          </motion.div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 lg:py-12">
        <h1 className="text-3xl lg:text-4xl font-heading font-bold text-foreground mb-8">
          Checkout
        </h1>

        {!user && (
          <div className="bg-muted/50 rounded-lg p-4 mb-6 flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Already have an account?{' '}
              <Link to="/auth" className="text-primary font-medium hover:underline">
                Sign in
              </Link>{' '}
              for faster checkout
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Checkout Form */}
            <div className="lg:col-span-2 space-y-8">
              {/* Contact Information */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-card rounded-xl border border-border p-6"
              >
                <h2 className="text-xl font-heading font-bold text-foreground mb-6">
                  Contact Information
                </h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="firstName">First Name</Label>
                    <Input
                      id="firstName"
                      name="firstName"
                      value={formData.firstName}
                      onChange={handleInputChange}
                      className="mt-1"
                    />
                    {errors.firstName && (
                      <p className="text-sm text-destructive mt-1">{errors.firstName}</p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="lastName">Last Name</Label>
                    <Input
                      id="lastName"
                      name="lastName"
                      value={formData.lastName}
                      onChange={handleInputChange}
                      className="mt-1"
                    />
                    {errors.lastName && (
                      <p className="text-sm text-destructive mt-1">{errors.lastName}</p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className="mt-1"
                    />
                    {errors.email && (
                      <p className="text-sm text-destructive mt-1">{errors.email}</p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input
                      id="phone"
                      name="phone"
                      type="tel"
                      placeholder="+254 7XX XXX XXX"
                      value={formData.phone}
                      onChange={handleInputChange}
                      className="mt-1"
                    />
                    {errors.phone && (
                      <p className="text-sm text-destructive mt-1">{errors.phone}</p>
                    )}
                  </div>
                </div>
              </motion.div>

              {/* Delivery Location */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-card rounded-xl border border-border p-6"
              >
                <h2 className="text-xl font-heading font-bold text-foreground mb-6">
                  Delivery Location
                </h2>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="address">Delivery Address / Location</Label>
                    <Input
                      id="address"
                      name="address"
                      placeholder="e.g., Westlands, ABC Apartments, House 12"
                      value={formData.address}
                      onChange={handleInputChange}
                      className="mt-1"
                    />
                    {errors.address && (
                      <p className="text-sm text-destructive mt-1">{errors.address}</p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="city">City</Label>
                    <Input
                      id="city"
                      name="city"
                      value={formData.city}
                      onChange={handleInputChange}
                      className="mt-1"
                    />
                    {errors.city && (
                      <p className="text-sm text-destructive mt-1">{errors.city}</p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="notes">Delivery Instructions (Optional)</Label>
                    <Textarea
                      id="notes"
                      name="notes"
                      placeholder="Any special instructions, landmarks, or preferred delivery time..."
                      value={formData.notes}
                      onChange={handleInputChange}
                      className="mt-1"
                    />
                  </div>
                </div>
              </motion.div>

              {/* Payment Method */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-card rounded-xl border border-border p-6"
              >
                <h2 className="text-xl font-heading font-bold text-foreground mb-6">
                  Payment Method
                </h2>
                <RadioGroup 
                  value={paymentMethod} 
                  onValueChange={(v) => setPaymentMethod(v as 'pesapal' | 'cash_on_delivery')}
                >
                  <div className="space-y-4">
                    <label
                      className={`flex items-start gap-4 p-4 rounded-lg border cursor-pointer transition-colors ${
                        paymentMethod === 'pesapal'
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:border-muted-foreground'
                      }`}
                    >
                      <RadioGroupItem value="pesapal" id="pesapal" className="mt-1" />
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <CreditCard className="h-6 w-6 text-primary" />
                          <span className="font-medium text-foreground">Pay Online (M-Pesa, Card, Bank)</span>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          Secure payment via Pesapal. Pay with M-Pesa, Visa, Mastercard, or Bank Transfer.
                        </p>
                      </div>
                    </label>

                    <label
                      className={`flex items-start gap-4 p-4 rounded-lg border cursor-pointer transition-colors ${
                        paymentMethod === 'cash_on_delivery'
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:border-muted-foreground'
                      }`}
                    >
                      <RadioGroupItem value="cash_on_delivery" id="cod" className="mt-1" />
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <Truck className="h-6 w-6 text-foreground" />
                          <span className="font-medium text-foreground">Cash on Delivery</span>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          Pay with cash when your order is delivered.
                        </p>
                      </div>
                    </label>
                  </div>
                </RadioGroup>
              </motion.div>
            </div>

            {/* Order Summary */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              className="lg:sticky lg:top-32 h-fit"
            >
              <div className="bg-card rounded-xl border border-border p-6">
                <h2 className="text-xl font-heading font-bold text-foreground mb-6">
                  Order Summary
                </h2>

                <div className="space-y-4 mb-6">
                  {items.map((item) => (
                    <div key={`${item.product.id}-${item.selectedColor}`} className="flex gap-3">
                      <div className="w-16 h-16 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                        {item.product.images?.[0] && (
                          <img
                            src={item.product.images[0]}
                            alt={item.product.name}
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground line-clamp-1">
                          {item.product.name}
                        </p>
                        {item.selectedColor && (
                          <p className="text-xs text-muted-foreground">
                            Color: {item.selectedColor}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          Qty: {item.quantity}
                        </p>
                        <p className="text-sm font-medium text-foreground">
                          {formatPrice(Number(item.product.price) * item.quantity)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-border pt-4 space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-medium text-foreground">{formatPrice(totalPrice)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">VAT (3%)</span>
                    <span className="font-medium text-foreground">{formatPrice(vat)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Delivery</span>
                    <span className="font-medium text-green-600">
                      To be arranged
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Our team will contact you to arrange delivery
                  </p>
                  <div className="border-t border-border pt-3">
                    <div className="flex justify-between">
                      <span className="font-medium text-foreground">Total</span>
                      <span className="text-xl font-bold text-foreground">
                        {formatPrice(grandTotal)}
                      </span>
                    </div>
                  </div>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="w-full mt-6"
                  disabled={isProcessing}
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing...
                    </>
                  ) : paymentMethod === 'pesapal' ? (
                    <>
                      Pay Now
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </>
                  ) : (
                    <>
                      Place Order
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </>
                  )}
                </Button>

                <p className="text-xs text-muted-foreground text-center mt-4">
                  By placing your order, you agree to our Terms of Service
                </p>
              </div>
            </motion.div>
          </div>
        </form>
      </div>
    </Layout>
  );
};

export default Checkout;
