import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShoppingBag, Star, Zap, Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatPrice } from '@/lib/formatters';
import { useCart } from '@/contexts/CartContext';
import { useToast } from '@/hooks/use-toast';
import { useSettings } from '@/contexts/SettingsContext';
import { cn } from '@/lib/utils';
import type { Product } from '@/hooks/useProducts';

interface ProductCardProps {
  product: Product;
  index?: number;
}

const ProductCard = ({ product, index = 0 }: ProductCardProps) => {
  const navigate = useNavigate();
  const { addToCart, setIsPreorder } = useCart();
  const { toast } = useToast();
  const { settings } = useSettings();

  const isInStock = product.stock_quantity > 0;

  // Get aspect ratio from settings
  const imageFormat = settings.product_image_format || 'square';
  const aspectRatioClass = {
    square: 'aspect-square',
    portrait: 'aspect-[3/4]',
    landscape: 'aspect-[4/3]',
  }[imageFormat] || 'aspect-square';

  // Custom dimensions from settings
  const customStyle = settings.product_image_width && settings.product_image_height
    ? { maxWidth: `${settings.product_image_width}px` }
    : undefined;

  const getCartProduct = () => ({
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description || '',
    price: product.price,
    originalPrice: product.original_price || undefined,
    images: product.images || [],
    categoryId: product.category_id,
    subcategoryId: product.subcategory_id || '',
    inStock: product.stock_quantity > 0,
    rating: Number(product.rating) || 0,
    reviews: product.review_count || 0,
    colors: product.colors || undefined,
    dimensions: product.dimensions || undefined,
    material: product.materials?.[0] || undefined,
    featured: product.is_featured || false,
    new: false,
  });

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    addToCart(getCartProduct(), 1, product.colors?.[0]);
    toast({
      title: "Added to cart",
      description: `${product.name} has been added to your cart.`,
    });
  };

  const handleBuyNow = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    setIsPreorder(false);
    addToCart(getCartProduct(), 1, product.colors?.[0]);
    navigate('/checkout');
  };

  const handleMakeOrder = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    setIsPreorder(true);
    addToCart(getCartProduct(), 1, product.colors?.[0]);
    toast({
      title: "Pre-order added",
      description: `${product.name} has been added as a pre-order.`,
    });
    navigate('/checkout');
  };

  const isNew = new Date(product.created_at).getTime() > Date.now() - 30 * 24 * 60 * 60 * 1000;
  const images = product.images || [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.1 }}
      style={customStyle}
      className="w-full"
    >
      <Link to={`/product/${product.slug}`} className="group block">
        <div className={cn('relative rounded-xl overflow-hidden bg-muted mb-4', aspectRatioClass)}>
          <img
            src={images[0] || '/placeholder.svg'}
            alt={product.name}
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />

          {/* Badges */}
          <div className="absolute top-3 left-3 flex flex-col gap-2">
            {isNew && (
              <Badge className="bg-gold text-accent-foreground hover:bg-gold">
                New
              </Badge>
            )}
            {product.original_price && (
              <Badge variant="destructive">
                Sale
              </Badge>
            )}
            {!isInStock && (
              <Badge variant="outline" className="bg-background/80 text-muted-foreground border-muted-foreground/30">
                Out of Stock
              </Badge>
            )}
          </div>
          {/* Stock indicator */}
          {isInStock && product.stock_quantity <= 5 && (
            <div className="absolute top-3 right-3">
              <Badge className="bg-orange-500 text-white hover:bg-orange-500 text-xs">
                Only {product.stock_quantity} left
              </Badge>
            </div>
          )}

          {/* Quick Action Buttons */}
          <div className="absolute bottom-3 left-3 right-3 opacity-0 transform translate-y-4 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300 flex flex-col gap-2">
            {isInStock ? (
              <>
                <Button
                  onClick={handleAddToCart}
                  className="w-full shadow-elevated"
                  size="sm"
                >
                  <ShoppingBag className="mr-2 h-4 w-4" />
                  Add to Cart
                </Button>
                <Button
                  onClick={handleBuyNow}
                  variant="secondary"
                  className="w-full shadow-elevated"
                  size="sm"
                >
                  <Zap className="mr-2 h-4 w-4" />
                  Buy Now
                </Button>
              </>
            ) : (
              <>
                <Button
                  disabled
                  variant="outline"
                  className="w-full"
                  size="sm"
                >
                  Out of Stock
                </Button>
                <Button
                  onClick={handleMakeOrder}
                  className="w-full shadow-elevated"
                  size="sm"
                >
                  <Package className="mr-2 h-4 w-4" />
                  Make an Order
                </Button>
              </>
            )}
          </div>
        </div>

        <div>
          <div className="flex items-center gap-1 mb-1">
            <Star className="h-4 w-4 fill-gold text-gold" />
            <span className="text-sm font-medium text-foreground">{Number(product.rating).toFixed(1)}</span>
            <span className="text-sm text-muted-foreground">({product.review_count})</span>
          </div>
          <h3 className="font-medium text-foreground group-hover:text-gold transition-colors line-clamp-1">
            {product.name}
          </h3>
          <div className="flex items-center gap-2 mt-1">
            <span className="font-bold text-foreground">{formatPrice(product.price)}</span>
            {product.original_price && (
              <span className="text-sm text-muted-foreground line-through">
                {formatPrice(product.original_price)}
              </span>
            )}
          </div>
        </div>
      </Link>
    </motion.div>
  );
};

export default ProductCard;
