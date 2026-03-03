import { Truck, Clock, MapPin, Package } from 'lucide-react';
import { motion } from 'framer-motion';
import Layout from '@/components/layout/Layout';

const ShippingInfo = () => {
  return (
    <Layout>
      <div className="container mx-auto px-4 py-12 lg:py-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-3xl mx-auto"
        >
          <h1 className="text-3xl lg:text-4xl font-heading font-bold text-foreground text-center mb-4">
            Shipping Information
          </h1>
          <p className="text-muted-foreground text-center mb-12">
            Everything you need to know about our delivery services
          </p>

          <div className="grid gap-8">
            {/* Delivery Areas */}
            <div className="bg-card rounded-xl border border-border p-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-lg bg-gold/10 flex items-center justify-center flex-shrink-0">
                  <MapPin className="h-6 w-6 text-gold" />
                </div>
                <div>
                  <h2 className="text-xl font-heading font-semibold text-foreground mb-3">
                    Delivery Areas
                  </h2>
                  <p className="text-muted-foreground mb-4">
                    We deliver across Kenya with special focus on major towns and cities:
                  </p>
                  <ul className="space-y-2 text-muted-foreground">
                    <li>• <strong className="text-foreground">Nairobi & Environs:</strong> Same-day or next-day delivery available</li>
                    <li>• <strong className="text-foreground">Mombasa:</strong> 3-5 business days</li>
                    <li>• <strong className="text-foreground">Kisumu:</strong> 3-5 business days</li>
                    <li>• <strong className="text-foreground">Nakuru:</strong> 2-4 business days</li>
                    <li>• <strong className="text-foreground">Other Towns:</strong> 5-7 business days</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Delivery Times */}
            <div className="bg-card rounded-xl border border-border p-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-lg bg-gold/10 flex items-center justify-center flex-shrink-0">
                  <Clock className="h-6 w-6 text-gold" />
                </div>
                <div>
                  <h2 className="text-xl font-heading font-semibold text-foreground mb-3">
                    Delivery Times
                  </h2>
                  <ul className="space-y-3 text-muted-foreground">
                    <li>
                      <strong className="text-foreground">Standard Delivery:</strong> 3-7 business days
                      <br />
                      <span className="text-sm">Free on orders above KSh 50,000</span>
                    </li>
                    <li>
                      <strong className="text-foreground">Express Delivery (Nairobi):</strong> 1-2 business days
                      <br />
                      <span className="text-sm">KSh 1,500 flat rate</span>
                    </li>
                    <li>
                      <strong className="text-foreground">Same-Day Delivery (Nairobi CBD):</strong> Order by 12pm
                      <br />
                      <span className="text-sm">KSh 2,500 flat rate</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Delivery Process */}
            <div className="bg-card rounded-xl border border-border p-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-lg bg-gold/10 flex items-center justify-center flex-shrink-0">
                  <Truck className="h-6 w-6 text-gold" />
                </div>
                <div>
                  <h2 className="text-xl font-heading font-semibold text-foreground mb-3">
                    Delivery Process
                  </h2>
                  <ol className="space-y-3 text-muted-foreground">
                    <li><strong className="text-foreground">1. Order Confirmation:</strong> You'll receive an email and SMS confirming your order</li>
                    <li><strong className="text-foreground">2. Processing:</strong> Our team prepares and quality-checks your furniture</li>
                    <li><strong className="text-foreground">3. Dispatch:</strong> You'll be notified when your order is on its way</li>
                    <li><strong className="text-foreground">4. Delivery Call:</strong> Our delivery team will call 30 minutes before arrival</li>
                    <li><strong className="text-foreground">5. Setup:</strong> We offer free assembly for select items in Nairobi</li>
                  </ol>
                </div>
              </div>
            </div>

            {/* Large Items */}
            <div className="bg-card rounded-xl border border-border p-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-lg bg-gold/10 flex items-center justify-center flex-shrink-0">
                  <Package className="h-6 w-6 text-gold" />
                </div>
                <div>
                  <h2 className="text-xl font-heading font-semibold text-foreground mb-3">
                    Large Item Delivery
                  </h2>
                  <p className="text-muted-foreground mb-4">
                    For large furniture items like sofas, beds, and dining sets:
                  </p>
                  <ul className="space-y-2 text-muted-foreground">
                    <li>• White-glove delivery service available</li>
                    <li>• Items delivered to your room of choice</li>
                    <li>• Free removal of packaging materials</li>
                    <li>• Assembly service available (additional fee may apply)</li>
                    <li>• Please ensure doorways and staircases can accommodate the furniture</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </Layout>
  );
};

export default ShippingInfo;
