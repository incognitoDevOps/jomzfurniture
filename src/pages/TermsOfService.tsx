import Layout from '@/components/layout/Layout';
import { useSettings } from '@/contexts/SettingsContext';

const TermsOfService = () => {
  const { settings } = useSettings();
  const storeName = settings.store_name || 'Morara Home Furniture';
  const contactEmail = settings.contact_email || 'info@morarahomefurniture.co.ke';

  return (
    <Layout>
      <div className="container mx-auto px-4 py-12 lg:py-16">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl lg:text-4xl font-heading font-bold mb-8">Terms of Service</h1>
          
          <div className="prose prose-lg max-w-none space-y-8 text-muted-foreground">
            <p className="text-lg">
              Last updated: {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            </p>

            <section>
              <h2 className="text-xl font-heading font-semibold text-foreground mb-4">1. Acceptance of Terms</h2>
              <p>
                By accessing and using the {storeName} website, you accept and agree to be bound by these Terms of Service. 
                If you do not agree to these terms, please do not use our website or services.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-heading font-semibold text-foreground mb-4">2. Products and Services</h2>
              <p>
                We strive to display our products as accurately as possible. However, we cannot guarantee that your device's 
                display will accurately reflect actual product colors. All products are subject to availability, and we 
                reserve the right to discontinue any product at any time.
              </p>
              <ul className="list-disc pl-6 space-y-2 mt-3">
                <li>Product images are for illustration purposes and may vary slightly from actual items</li>
                <li>Dimensions and specifications are approximate and may have minor variations</li>
                <li>Prices are subject to change without prior notice</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-heading font-semibold text-foreground mb-4">3. Orders and Payment</h2>
              <p>
                When you place an order through our website, you are making an offer to purchase products. 
                We reserve the right to accept or decline your order for any reason.
              </p>
              <ul className="list-disc pl-6 space-y-2 mt-3">
                <li>All prices are displayed in Kenyan Shillings (KES)</li>
                <li>Payment must be made in full before order processing (except for Cash on Delivery)</li>
                <li>We accept M-Pesa, Pesapal, and Cash on Delivery payment methods</li>
                <li>Orders are subject to product availability and payment verification</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-heading font-semibold text-foreground mb-4">4. Delivery</h2>
              <p>
                We deliver furniture to locations within Kenya. Delivery times are estimates and may vary based on 
                location and product availability.
              </p>
              <ul className="list-disc pl-6 space-y-2 mt-3">
                <li>Delivery fees are calculated based on your location</li>
                <li>You are responsible for ensuring accurate delivery information</li>
                <li>Someone must be present to receive the delivery</li>
                <li>Please inspect items upon delivery and report any damage immediately</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-heading font-semibold text-foreground mb-4">5. Returns and Refunds</h2>
              <p>
                Please refer to our Returns & Exchanges page for detailed information about our return policy. 
                In general:
              </p>
              <ul className="list-disc pl-6 space-y-2 mt-3">
                <li>Returns must be initiated within 7 days of delivery</li>
                <li>Items must be unused and in original packaging</li>
                <li>Custom or made-to-order items cannot be returned</li>
                <li>Refunds will be processed within 14 business days</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-heading font-semibold text-foreground mb-4">6. User Accounts</h2>
              <p>
                When you create an account with us, you are responsible for:
              </p>
              <ul className="list-disc pl-6 space-y-2 mt-3">
                <li>Maintaining the confidentiality of your account credentials</li>
                <li>All activities that occur under your account</li>
                <li>Providing accurate and complete information</li>
                <li>Notifying us immediately of any unauthorized use</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-heading font-semibold text-foreground mb-4">7. Intellectual Property</h2>
              <p>
                All content on this website, including text, graphics, logos, images, and software, is the property 
                of {storeName} and is protected by copyright and other intellectual property laws. You may not 
                reproduce, distribute, or use any content without our prior written permission.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-heading font-semibold text-foreground mb-4">8. Limitation of Liability</h2>
              <p>
                To the fullest extent permitted by law, {storeName} shall not be liable for any indirect, incidental, 
                special, consequential, or punitive damages arising out of your use of our website or products.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-heading font-semibold text-foreground mb-4">9. Governing Law</h2>
              <p>
                These Terms of Service shall be governed by and construed in accordance with the laws of Kenya. 
                Any disputes arising from these terms shall be subject to the exclusive jurisdiction of the courts of Kenya.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-heading font-semibold text-foreground mb-4">10. Changes to Terms</h2>
              <p>
                We reserve the right to modify these Terms of Service at any time. Changes will be effective immediately 
                upon posting to the website. Your continued use of the website after any changes constitutes acceptance 
                of the new terms.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-heading font-semibold text-foreground mb-4">11. Contact Us</h2>
              <p>
                If you have any questions about these Terms of Service, please contact us at{' '}
                <a href={`mailto:${contactEmail}`} className="text-primary hover:underline">
                  {contactEmail}
                </a>
              </p>
            </section>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default TermsOfService;
