import { RefreshCw, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import Layout from '@/components/layout/Layout';

const Returns = () => {
  return (
    <Layout>
      <div className="container mx-auto px-4 py-12 lg:py-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-3xl mx-auto"
        >
          <h1 className="text-3xl lg:text-4xl font-heading font-bold text-foreground text-center mb-4">
            Returns & Exchanges
          </h1>
          <p className="text-muted-foreground text-center mb-12">
            We want you to love your furniture. Here's our policy if you need to make a change.
          </p>

          <div className="grid gap-8">
            {/* Return Policy */}
            <div className="bg-card rounded-xl border border-border p-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-lg bg-gold/10 flex items-center justify-center flex-shrink-0">
                  <RefreshCw className="h-6 w-6 text-gold" />
                </div>
                <div>
                  <h2 className="text-xl font-heading font-semibold text-foreground mb-3">
                    Return Policy
                  </h2>
                  <p className="text-muted-foreground mb-4">
                    We offer a <strong className="text-foreground">14-day return policy</strong> on most items. 
                    If you're not completely satisfied with your purchase, you may return it within 14 days of delivery.
                  </p>
                  <ul className="space-y-2 text-muted-foreground">
                    <li>• Items must be unused and in original packaging</li>
                    <li>• Original tags and labels must be attached</li>
                    <li>• Proof of purchase (order number or receipt) required</li>
                    <li>• Refunds processed within 7-10 business days</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Eligible Items */}
            <div className="bg-card rounded-xl border border-border p-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center flex-shrink-0">
                  <CheckCircle className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <h2 className="text-xl font-heading font-semibold text-foreground mb-3">
                    Eligible for Returns
                  </h2>
                  <ul className="space-y-2 text-muted-foreground">
                    <li>• Standard furniture items in original condition</li>
                    <li>• Items damaged during shipping (report within 48 hours)</li>
                    <li>• Items significantly different from product description</li>
                    <li>• Wrong items delivered</li>
                    <li>• Defective products (manufacturing defects)</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Non-Eligible Items */}
            <div className="bg-card rounded-xl border border-border p-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-lg bg-destructive/10 flex items-center justify-center flex-shrink-0">
                  <XCircle className="h-6 w-6 text-destructive" />
                </div>
                <div>
                  <h2 className="text-xl font-heading font-semibold text-foreground mb-3">
                    Not Eligible for Returns
                  </h2>
                  <ul className="space-y-2 text-muted-foreground">
                    <li>• Custom-made or personalized items</li>
                    <li>• Items marked as "Final Sale" or clearance items</li>
                    <li>• Items that have been assembled</li>
                    <li>• Items showing signs of use, damage, or wear</li>
                    <li>• Mattresses and bedding (for hygiene reasons)</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Exchange Process */}
            <div className="bg-card rounded-xl border border-border p-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-lg bg-gold/10 flex items-center justify-center flex-shrink-0">
                  <AlertTriangle className="h-6 w-6 text-gold" />
                </div>
                <div>
                  <h2 className="text-xl font-heading font-semibold text-foreground mb-3">
                    How to Request a Return or Exchange
                  </h2>
                  <ol className="space-y-3 text-muted-foreground">
                    <li><strong className="text-foreground">1. Contact Us:</strong> Email us at returns@artisanhome.co.ke or call +254 700 123 456</li>
                    <li><strong className="text-foreground">2. Provide Details:</strong> Include your order number, item(s) to return, and reason</li>
                    <li><strong className="text-foreground">3. Get Approval:</strong> We'll review and send you a return authorization</li>
                    <li><strong className="text-foreground">4. Schedule Pickup:</strong> We'll arrange pickup or provide drop-off instructions</li>
                    <li><strong className="text-foreground">5. Inspection:</strong> Items are inspected upon receipt</li>
                    <li><strong className="text-foreground">6. Refund/Exchange:</strong> Processed within 7-10 business days</li>
                  </ol>
                </div>
              </div>
            </div>

            {/* Refund Information */}
            <div className="bg-muted/50 rounded-xl p-6">
              <h3 className="font-heading font-semibold text-foreground mb-2">Refund Information</h3>
              <p className="text-sm text-muted-foreground">
                Refunds are processed to the original payment method. M-Pesa refunds are typically processed within 3-5 business days. 
                For Cash on Delivery orders, refunds will be processed via M-Pesa to the phone number used during checkout.
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </Layout>
  );
};

export default Returns;
