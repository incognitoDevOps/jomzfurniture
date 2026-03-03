import { motion } from 'framer-motion';
import Layout from '@/components/layout/Layout';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

const faqs = [
  {
    category: 'Orders & Payments',
    questions: [
      {
        q: 'What payment methods do you accept?',
        a: 'We accept M-Pesa and Cash on Delivery (COD). For M-Pesa, you can pay via STK push during checkout. COD is available for orders within Nairobi and select locations.',
      },
      {
        q: 'How do I track my order?',
        a: 'You can track your order by visiting our Track Order page and entering your order number. You\'ll also receive SMS and email updates on your order status.',
      },
      {
        q: 'Can I cancel my order?',
        a: 'Yes, you can cancel your order before it\'s shipped by contacting our customer service team. Once shipped, you\'ll need to follow our return process.',
      },
      {
        q: 'Do you offer installment payments?',
        a: 'We\'re working on partnering with lipa pole pole services. Currently, we accept full payments via M-Pesa or Cash on Delivery.',
      },
    ],
  },
  {
    category: 'Delivery & Shipping',
    questions: [
      {
        q: 'How long does delivery take?',
        a: 'Standard delivery takes 3-7 business days depending on your location. Express delivery (1-2 days) is available in Nairobi. Same-day delivery is available within Nairobi CBD for orders placed before 12pm.',
      },
      {
        q: 'Do you deliver nationwide?',
        a: 'Yes, we deliver across Kenya. Delivery times and fees vary by location. Major towns typically receive deliveries within 3-5 business days.',
      },
      {
        q: 'Is assembly included?',
        a: 'Free assembly is included for most furniture items delivered within Nairobi. For other locations, we provide detailed assembly instructions, and assembly service can be arranged for an additional fee.',
      },
      {
        q: 'What if my furniture is damaged during delivery?',
        a: 'Please inspect your furniture upon delivery and report any damage within 48 hours. We\'ll arrange a replacement or refund at no extra cost.',
      },
    ],
  },
  {
    category: 'Products & Quality',
    questions: [
      {
        q: 'What materials are your furniture made from?',
        a: 'We use high-quality materials including solid wood, genuine leather, premium fabrics, and durable hardware. Material details are listed on each product page.',
      },
      {
        q: 'Do you offer custom furniture?',
        a: 'Yes, we offer customization options for select items including fabric choices, dimensions, and finishes. Contact us for custom orders.',
      },
      {
        q: 'What warranty do you offer?',
        a: 'Most of our furniture comes with a 2-year warranty covering manufacturing defects. Premium items may have extended warranties up to 5 years.',
      },
      {
        q: 'How do I care for my furniture?',
        a: 'Care instructions vary by material. Generally, avoid direct sunlight, clean spills immediately, and use appropriate cleaning products. Detailed care guides are provided with your purchase.',
      },
    ],
  },
  {
    category: 'Returns & Exchanges',
    questions: [
      {
        q: 'What is your return policy?',
        a: 'We offer a 14-day return policy on most items. Items must be unused, in original packaging, with all tags attached. Custom-made items and mattresses are not eligible for returns.',
      },
      {
        q: 'How do I initiate a return?',
        a: 'Contact us via email at returns@artisanhome.co.ke or call +254 700 123 456 with your order number and reason for return. We\'ll guide you through the process.',
      },
      {
        q: 'How long do refunds take?',
        a: 'Refunds are processed within 7-10 business days after we receive and inspect the returned item. M-Pesa refunds typically appear within 3-5 business days.',
      },
    ],
  },
];

const FAQs = () => {
  return (
    <Layout>
      <div className="container mx-auto px-4 py-12 lg:py-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-3xl mx-auto"
        >
          <h1 className="text-3xl lg:text-4xl font-heading font-bold text-foreground text-center mb-4">
            Frequently Asked Questions
          </h1>
          <p className="text-muted-foreground text-center mb-12">
            Find answers to common questions about our products and services
          </p>

          <div className="space-y-8">
            {faqs.map((section, sectionIndex) => (
              <div key={sectionIndex}>
                <h2 className="text-xl font-heading font-semibold text-foreground mb-4">
                  {section.category}
                </h2>
                <Accordion type="single" collapsible className="space-y-2">
                  {section.questions.map((faq, index) => (
                    <AccordionItem
                      key={index}
                      value={`${sectionIndex}-${index}`}
                      className="bg-card border border-border rounded-lg px-4"
                    >
                      <AccordionTrigger className="text-left hover:no-underline">
                        {faq.q}
                      </AccordionTrigger>
                      <AccordionContent className="text-muted-foreground">
                        {faq.a}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </div>
            ))}
          </div>

          <div className="mt-12 bg-muted/50 rounded-xl p-6 text-center">
            <h3 className="font-heading font-semibold text-foreground mb-2">
              Still have questions?
            </h3>
            <p className="text-muted-foreground mb-4">
              Can't find what you're looking for? Our customer service team is here to help.
            </p>
            <a
              href="/contact"
              className="inline-flex items-center justify-center rounded-lg bg-primary text-primary-foreground px-6 py-2 font-medium hover:bg-primary/90 transition-colors"
            >
              Contact Us
            </a>
          </div>
        </motion.div>
      </div>
    </Layout>
  );
};

export default FAQs;
