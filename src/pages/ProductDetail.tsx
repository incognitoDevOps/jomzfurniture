import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Star, Minus, Plus, ShoppingBag, Truck, Shield, ArrowLeft, Zap, Package } from 'lucide-react';
import Layout from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { useProductBySlug, useRelatedProducts } from '@/hooks/useProducts';
import { useProductVariants, useVariantType } from '@/hooks/useVariants';
import { useCategoryBySlug } from '@/hooks/useCategories';
import { formatPrice } from '@/lib/formatters';
import { useCart } from '@/contexts/CartContext';
import { useToast } from '@/hooks/use-toast';
import ProductCard from '@/components/products/ProductCard';
import ProductReviews from '@/components/products/ProductReviews';
import WishlistButton from '@/components/products/WishlistButton';
import ImageGallery from '@/components/products/ImageGallery';
import { cn } from '@/lib/utils';

const ProductDetail = () => {
  const { slug } = useParams();
  const navigate = useNavigate();

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);
  const { addToCart, clearCart, setIsPreorder } = useCart();
  const { toast } = useToast();
  
  const { data: product, isLoading } = useProductBySlug(slug || '');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);

  // Fetch variants for this product
  const { data: variants } = useProductVariants(product?.id || null);
  const { data: variantType } = useVariantType(product?.subcategory_id || null);
  const [selectedVariant, setSelectedVariant] = useState<{ id: string; name: string; price: number } | null>(null);

  // Fetch category info
  const { data: categoryData } = useCategoryBySlug(
    product?.category_id ? '' : ''
  );

  // Fetch related products
  const { data: relatedProducts } = useRelatedProducts(
    product?.category_id || '',
    product?.id || ''
  );

  // Set initial color and variant when product loads
  useEffect(() => {
    if (product?.colors?.[0] && !selectedColor) {
      setSelectedColor(product.colors[0]);
    }
  }, [product]);

  // Set default variant when variants load
  useEffect(() => {
    if (variants && variants.length > 0 && !selectedVariant) {
      const defaultVariant = variants.find(v => v.is_default) || variants[0];
      setSelectedVariant({
        id: defaultVariant.id,
        name: defaultVariant.name,
        price: Number(defaultVariant.price),
      });
    }
  }, [variants]);

  if (isLoading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-8 lg:py-12">
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-16">
            <Skeleton className="aspect-square rounded-xl" />
            <div className="space-y-4">
              <Skeleton className="h-8 w-1/2" />
              <Skeleton className="h-12 w-3/4" />
              <Skeleton className="h-6 w-1/4" />
              <Skeleton className="h-24 w-full" />
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (!product) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-24 text-center">
          <h1 className="text-2xl font-heading font-bold mb-4">Product not found</h1>
          <Button onClick={() => navigate(-1)}>
            <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
          </Button>
        </div>
      </Layout>
    );
  }

  const images = product.images || [];
  const colors = product.colors || [];
  const materials = product.materials || [];
  const isNew = new Date(product.created_at).getTime() > Date.now() - 30 * 24 * 60 * 60 * 1000;
  
  // Check stock - if we have variants, check variant stock; otherwise use product stock
  const hasVariants = variants && variants.length > 0;
  const currentVariantStock = selectedVariant 
    ? variants?.find(v => v.id === selectedVariant.id)?.stock_quantity || 0
    : 0;
  const inStock = hasVariants ? currentVariantStock > 0 : product.stock_quantity > 0;
  const stockQuantity = hasVariants ? currentVariantStock : product.stock_quantity;
  
  // Price to display - variant price if selected, otherwise product price
  const displayPrice = selectedVariant?.price || product.price;

  const handleAddToCart = () => {
    const cartProduct = {
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description || '',
      price: displayPrice,
      originalPrice: product.original_price || undefined,
      images: images,
      categoryId: product.category_id,
      subcategoryId: product.subcategory_id || '',
      inStock: inStock,
      rating: Number(product.rating) || 0,
      reviews: product.review_count || 0,
      colors: colors.length > 0 ? colors : undefined,
      dimensions: product.dimensions || undefined,
      material: materials[0] || undefined,
      featured: product.is_featured || false,
      new: isNew,
    };
    
    addToCart(cartProduct, quantity, selectedColor, selectedVariant || undefined);
    toast({
      title: "Added to cart",
      description: `${quantity}x ${product.name}${selectedVariant ? ` (${selectedVariant.name})` : ''} has been added to your cart.`,
    });
  };

  const handleBuyNow = () => {
    // Clear cart and add this product, then go to checkout
    clearCart();
    setIsPreorder(false);
    const cartProduct = {
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description || '',
      price: displayPrice,
      originalPrice: product.original_price || undefined,
      images: images,
      categoryId: product.category_id,
      subcategoryId: product.subcategory_id || '',
      inStock: inStock,
      rating: Number(product.rating) || 0,
      reviews: product.review_count || 0,
      colors: colors.length > 0 ? colors : undefined,
      dimensions: product.dimensions || undefined,
      material: materials[0] || undefined,
      featured: product.is_featured || false,
      new: isNew,
    };
    addToCart(cartProduct, quantity, selectedColor, selectedVariant || undefined);
    navigate('/checkout');
  };

  const handleMakeOrder = () => {
    // Clear cart, add this product as preorder, and go to checkout
    clearCart();
    setIsPreorder(true);
    const cartProduct = {
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description || '',
      price: displayPrice,
      originalPrice: product.original_price || undefined,
      images: images,
      categoryId: product.category_id,
      subcategoryId: product.subcategory_id || '',
      inStock: false,
      rating: Number(product.rating) || 0,
      reviews: product.review_count || 0,
      colors: colors.length > 0 ? colors : undefined,
      dimensions: product.dimensions || undefined,
      material: materials[0] || undefined,
      featured: product.is_featured || false,
      new: isNew,
    };
    addToCart(cartProduct, quantity, selectedColor, selectedVariant || undefined);
    navigate('/checkout');
  };

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 lg:py-12">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-muted-foreground mb-8">
          <button onClick={() => navigate('/')} className="hover:text-foreground transition-colors">
            Home
          </button>
          <span>/</span>
          <span className="text-foreground">{product.name}</span>
        </nav>

        {/* Product Section */}
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-16">
          {/* Images Gallery with Zoom */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            className="relative"
          >
            {/* Badges */}
            {isNew && (
              <Badge className="absolute top-4 left-4 z-20 bg-gold text-accent-foreground hover:bg-gold">
                New
              </Badge>
            )}
            {product.original_price && (
              <Badge variant="destructive" className="absolute top-4 right-4 z-20">
                Sale
              </Badge>
            )}
            
            <ImageGallery images={images} productName={product.name} />
          </motion.div>

          {/* Details */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <div className="flex items-center gap-2 mb-4">
              <div className="flex items-center">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={cn(
                      'h-5 w-5',
                      i < Math.floor(Number(product.rating) || 0)
                        ? 'fill-gold text-gold'
                        : 'text-muted-foreground'
                    )}
                  />
                ))}
              </div>
              <span className="text-sm text-muted-foreground">
                ({product.review_count} reviews)
              </span>
            </div>

            <h1 className="text-3xl lg:text-4xl font-heading font-bold text-foreground mb-4">
              {product.name}
            </h1>

            <div className="flex items-center gap-4 mb-6">
              <span className="text-3xl font-bold text-foreground">
                {formatPrice(displayPrice)}
              </span>
              {product.original_price && !hasVariants && (
                <span className="text-xl text-muted-foreground line-through">
                  {formatPrice(product.original_price)}
                </span>
              )}
            </div>

            <p className="text-muted-foreground leading-relaxed mb-8">
              {product.description}
            </p>

            {/* Variant Selection */}
            {hasVariants && variantType && (
              <div className="mb-6">
                <p className="font-medium text-foreground mb-3">
                  {variantType.name}: <span className="text-muted-foreground">{selectedVariant?.name}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {variants?.map((variant) => (
                    <button
                      key={variant.id}
                      onClick={() => setSelectedVariant({
                        id: variant.id,
                        name: variant.name,
                        price: Number(variant.price),
                      })}
                      className={cn(
                        'px-4 py-2 rounded-lg border text-sm font-medium transition-colors',
                        selectedVariant?.id === variant.id
                          ? 'border-gold bg-gold/10 text-foreground'
                          : 'border-border text-muted-foreground hover:border-foreground'
                      )}
                    >
                      {variant.name} - {formatPrice(Number(variant.price))}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Color Selection */}
            {colors.length > 0 && (
              <div className="mb-6">
                <p className="font-medium text-foreground mb-3">
                  Color: <span className="text-muted-foreground">{selectedColor}</span>
                </p>
                <div className="flex gap-2">
                  {colors.map((color) => (
                    <button
                      key={color}
                      onClick={() => setSelectedColor(color)}
                      className={cn(
                        'px-4 py-2 rounded-lg border text-sm font-medium transition-colors',
                        selectedColor === color
                          ? 'border-gold bg-gold/10 text-foreground'
                          : 'border-border text-muted-foreground hover:border-foreground'
                      )}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity */}
            <div className="mb-8">
              <p className="font-medium text-foreground mb-3">Quantity</p>
              <div className="flex items-center gap-4">
                <div className="flex items-center border border-border rounded-lg">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                  <span className="w-12 text-center font-medium">{quantity}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setQuantity(quantity + 1)}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                <span className="text-sm text-muted-foreground">
                  {inStock ? `${product.stock_quantity} in stock` : 'Out of Stock'}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-3 mb-8">
              {inStock ? (
                <>
                  <div className="flex gap-4">
                    <Button
                      size="lg"
                      className="flex-1"
                      onClick={handleAddToCart}
                    >
                      <ShoppingBag className="mr-2 h-5 w-5" />
                      Add to Cart
                    </Button>
                    <WishlistButton productId={product.id} />
                  </div>
                  <Button
                    size="lg"
                    variant="secondary"
                    className="w-full"
                    onClick={handleBuyNow}
                  >
                    <Zap className="mr-2 h-5 w-5" />
                    Buy Now
                  </Button>
                </>
              ) : (
                <>
                  <div className="flex gap-4">
                    <Button
                      size="lg"
                      className="flex-1"
                      disabled
                      variant="outline"
                    >
                      <ShoppingBag className="mr-2 h-5 w-5" />
                      Out of Stock
                    </Button>
                    <WishlistButton productId={product.id} />
                  </div>
                  <Button
                    size="lg"
                    variant="default"
                    className="w-full"
                    onClick={handleMakeOrder}
                  >
                    <Package className="mr-2 h-5 w-5" />
                    Make an Order
                  </Button>
                </>
              )}
            </div>

            {/* Features */}
            <div className="space-y-4 py-6 border-t border-border">
              <div className="flex items-center gap-3 text-sm">
                <Truck className="h-5 w-5 text-gold" />
                <span>Free delivery on orders above KSh 50,000</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Shield className="h-5 w-5 text-gold" />
                <span>2-year warranty included</span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="details" className="mt-16">
          <TabsList className="w-full justify-start border-b border-border rounded-none bg-transparent h-auto p-0">
            <TabsTrigger
              value="details"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-gold data-[state=active]:bg-transparent"
            >
              Details
            </TabsTrigger>
            <TabsTrigger
              value="reviews"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-gold data-[state=active]:bg-transparent"
            >
              Reviews
            </TabsTrigger>
            <TabsTrigger
              value="shipping"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-gold data-[state=active]:bg-transparent"
            >
              Shipping
            </TabsTrigger>
          </TabsList>
          <TabsContent value="details" className="pt-6">
            <div className="max-w-2xl">
              <p className="text-muted-foreground leading-relaxed mb-4">
                {product.description}
              </p>
              {materials.length > 0 && (
                <p className="text-sm">
                  <span className="font-medium text-foreground">Materials:</span>{' '}
                  <span className="text-muted-foreground">{materials.join(', ')}</span>
                </p>
              )}
              {product.dimensions && (
                <p className="text-sm mt-2">
                  <span className="font-medium text-foreground">Dimensions:</span>{' '}
                  <span className="text-muted-foreground">{product.dimensions}</span>
                </p>
              )}
            </div>
          </TabsContent>
          <TabsContent value="reviews" className="pt-6">
            <ProductReviews productId={product.id} />
          </TabsContent>
          <TabsContent value="shipping" className="pt-6">
            <div className="max-w-2xl text-muted-foreground space-y-2">
              <p>• Free delivery on orders above KSh 50,000</p>
              <p>• Standard delivery: 3-7 business days</p>
              <p>• Express delivery available in Nairobi</p>
              <p>• Assembly service available for select items</p>
            </div>
          </TabsContent>
        </Tabs>

        {/* Related Products */}
        {relatedProducts && relatedProducts.length > 0 && (
          <section className="mt-20">
            <h2 className="text-2xl font-heading font-bold text-foreground mb-8">
              You May Also Like
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
              {relatedProducts.map((relatedProduct, index) => (
                <ProductCard key={relatedProduct.id} product={relatedProduct} index={index} />
              ))}
            </div>
          </section>
        )}
      </div>
    </Layout>
  );
};

export default ProductDetail;
