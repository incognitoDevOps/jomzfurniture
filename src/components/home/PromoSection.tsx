import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';

const PromoSection = () => {
  return (
    <section className="py-16 lg:py-24 bg-background">
      <div className="container mx-auto px-4">
        <div className="grid lg:grid-cols-2 gap-6 lg:gap-8">
          {/* Large Promo */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="relative rounded-2xl overflow-hidden aspect-[4/3] lg:aspect-auto lg:row-span-2"
          >
            <img
              src="https://images.unsplash.com/photo-1616594039964-ae9021a400a0?w=1200&q=80"
              alt="Bedroom collection"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-foreground/70 to-transparent" />
            <div className="absolute inset-0 flex flex-col justify-center p-8 lg:p-12">
              <span className="text-gold font-medium text-sm tracking-wider uppercase mb-2">
                Limited Time Offer
              </span>
              <h3 className="text-3xl lg:text-4xl font-heading font-bold text-primary-foreground mb-4">
                Up to 30% Off<br />Bedroom Collection
              </h3>
              <Button asChild variant="secondary" className="w-fit">
                <Link to="/category/bedroom">
                  Shop Now <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </motion.div>

          {/* Small Promo 1 */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="relative rounded-2xl overflow-hidden aspect-[2/1]"
          >
            <img
              src="https://images.unsplash.com/photo-1618220179428-22790b461013?w=800&q=80"
              alt="New arrivals"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-foreground/60 to-transparent" />
            <div className="absolute inset-0 flex flex-col justify-center p-6 lg:p-8">
              <span className="text-gold font-medium text-sm tracking-wider uppercase mb-1">
                Just Arrived
              </span>
              <h3 className="text-xl lg:text-2xl font-heading font-bold text-primary-foreground mb-3">
                New Dining<br />Collection
              </h3>
              <Link
                to="/category/dining-room"
                className="text-primary-foreground font-medium text-sm flex items-center gap-1 hover:text-gold transition-colors"
              >
                Explore <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </motion.div>

          {/* Small Promo 2 */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="relative rounded-2xl overflow-hidden aspect-[2/1] bg-primary"
          >
            <div className="absolute inset-0 flex flex-col justify-center p-6 lg:p-8">
              <span className="text-gold font-medium text-sm tracking-wider uppercase mb-1">
                Pay Easily
              </span>
              <h3 className="text-xl lg:text-2xl font-heading font-bold text-primary-foreground mb-3">
                M-Pesa & Cash<br />on Delivery
              </h3>
              <p className="text-primary-foreground/80 text-sm">
                Flexible payment options for your convenience
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default PromoSection;
