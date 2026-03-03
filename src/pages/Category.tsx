import { useState, useMemo, useEffect } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { SlidersHorizontal, Grid3X3, LayoutGrid, Star } from 'lucide-react';
import Layout from '@/components/layout/Layout';
import ProductCard from '@/components/products/ProductCard';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useCategoryBySlug, useSubcategoryBySlug } from '@/hooks/useCategories';
import { useProductsByCategory, useProductsBySubcategory } from '@/hooks/useProducts';
import { cn } from '@/lib/utils';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';

const Category = () => {
  const { categorySlug, subcategorySlug } = useParams();
  const location = useLocation();
  const [sortBy, setSortBy] = useState('featured');
  const [gridCols, setGridCols] = useState<3 | 4>(4);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 100000]);
  const [minRating, setMinRating] = useState<number>(0);
  const [showFilters, setShowFilters] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(false);

  // Scroll to top when category changes
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const { data: category, isLoading: categoryLoading } = useCategoryBySlug(categorySlug || '');
  const { data: subcategory } = useSubcategoryBySlug(categorySlug || '', subcategorySlug || '');
  
  const { data: categoryProducts, isLoading: productsLoading } = useProductsByCategory(category?.id || '');
  const { data: subcategoryProducts } = useProductsBySubcategory(subcategory?.id || '');

  const products = subcategory ? subcategoryProducts : categoryProducts;

  // Get max price for slider
  const maxPrice = useMemo(() => {
    if (!products || products.length === 0) return 100000;
    return Math.max(...products.map(p => p.price));
  }, [products]);

  // Compute stock stats for display
  const stockStats = useMemo(() => {
    if (!products) return { total: 0, inStock: 0, outOfStock: 0 };
    const inStock = products.filter(p => p.stock_quantity > 0).length;
    return { total: products.length, inStock, outOfStock: products.length - inStock };
  }, [products]);

  const filteredProducts = useMemo(() => {
    if (!products) return [];
    
    let result = [...products];

    // Apply in-stock filter
    if (inStockOnly) {
      result = result.filter(p => p.stock_quantity > 0);
    }

    // Apply price filter
    result = result.filter(p => p.price >= priceRange[0] && p.price <= priceRange[1]);

    // Apply rating filter
    if (minRating > 0) {
      result = result.filter(p => (Number(p.rating) || 0) >= minRating);
    }

    // Apply sorting
    switch (sortBy) {
      case 'price-low':
        result = result.sort((a, b) => a.price - b.price);
        break;
      case 'price-high':
        result = result.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        result = result.sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0));
        break;
      case 'new':
        result = result.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        break;
      default:
        result = result.sort((a, b) => (b.is_featured ? 1 : 0) - (a.is_featured ? 1 : 0));
    }

    return result;
  }, [products, sortBy, priceRange, minRating, inStockOnly]);

  if (categoryLoading) {
    return (
      <Layout>
        <Skeleton className="h-[300px] lg:h-[400px] w-full" />
        <div className="container mx-auto px-4 py-12">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 lg:gap-6">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="space-y-4">
                <Skeleton className="aspect-square rounded-xl" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ))}
          </div>
        </div>
      </Layout>
    );
  }

  if (!category) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-24 text-center">
          <h1 className="text-2xl font-heading font-bold">Category not found</h1>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      {/* Hero Banner */}
      <section className="relative h-[300px] lg:h-[400px] overflow-hidden">
        <img
          src={category.image_url || '/placeholder.svg'}
          alt={category.name}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-foreground/70 to-foreground/30" />
        <div className="absolute inset-0 flex items-center">
          <div className="container mx-auto px-4">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <h1 className="text-4xl lg:text-5xl font-heading font-bold text-primary-foreground mb-2">
                {subcategory?.name || category.name}
              </h1>
              <p className="text-primary-foreground/80 text-lg">
                {filteredProducts.length} products available
                {stockStats.total > 0 && (
                  <span className="ml-2 text-primary-foreground/60">
                    ({stockStats.inStock} in stock)
                  </span>
                )}
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Subcategories */}
      {!subcategory && category.subcategories && category.subcategories.length > 0 && (
        <section className="py-6 bg-muted border-b border-border">
          <div className="container mx-auto px-4">
            <div className="flex flex-wrap gap-2">
              {category.subcategories.map((sub) => (
                <Button
                  key={sub.id}
                  variant="secondary"
                  size="sm"
                  asChild
                >
                  <a href={`/category/${category.slug}/${sub.slug}`}>
                    {sub.name}
                  </a>
                </Button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Products */}
      <section className="py-12 lg:py-16">
        <div className="container mx-auto px-4">
          {/* Toolbar */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <Button
                variant={showFilters ? 'default' : 'outline'}
                size="sm"
                onClick={() => setShowFilters(!showFilters)}
                className="gap-2"
              >
                <SlidersHorizontal className="h-4 w-4" />
                Filters
              </Button>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="featured">Featured</SelectItem>
                  <SelectItem value="new">Newest</SelectItem>
                  <SelectItem value="price-low">Price: Low to High</SelectItem>
                  <SelectItem value="price-high">Price: High to Low</SelectItem>
                  <SelectItem value="rating">Highest Rated</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="hidden lg:flex items-center gap-2">
              <Button
                variant={gridCols === 3 ? 'default' : 'ghost'}
                size="icon"
                onClick={() => setGridCols(3)}
              >
                <Grid3X3 className="h-5 w-5" />
              </Button>
              <Button
                variant={gridCols === 4 ? 'default' : 'ghost'}
                size="icon"
                onClick={() => setGridCols(4)}
              >
                <LayoutGrid className="h-5 w-5" />
              </Button>
            </div>
          </div>

          {/* Filters Panel */}
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-8 p-6 bg-muted rounded-xl border border-border"
            >
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                {/* In Stock Only */}
                <div className="space-y-4">
                  <Label className="text-sm font-medium">Availability</Label>
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="in-stock-only"
                        checked={inStockOnly}
                        onCheckedChange={(checked) => setInStockOnly(checked === true)}
                      />
                      <label
                        htmlFor="in-stock-only"
                        className="text-sm font-medium leading-none cursor-pointer peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                      >
                        In Stock Only
                      </label>
                    </div>
                    <div className="flex gap-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-green-500" />
                        {stockStats.inStock} in stock
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-red-500" />
                        {stockStats.outOfStock} out of stock
                      </span>
                    </div>
                  </div>
                </div>

                {/* Price Range */}
                <div className="space-y-4">
                  <Label className="text-sm font-medium">Price Range</Label>
                  <Slider
                    value={priceRange}
                    onValueChange={(value) => setPriceRange(value as [number, number])}
                    max={maxPrice}
                    step={100}
                    className="w-full"
                  />
                  <div className="flex justify-between text-sm text-muted-foreground">
                    <span>KSh {priceRange[0].toLocaleString()}</span>
                    <span>KSh {priceRange[1].toLocaleString()}</span>
                  </div>
                </div>

                {/* Rating Filter */}
                <div className="space-y-4">
                  <Label className="text-sm font-medium">Minimum Rating</Label>
                  <div className="flex flex-wrap gap-2">
                    {[0, 1, 2, 3, 4].map((rating) => (
                      <Button
                        key={rating}
                        variant={minRating === rating ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setMinRating(rating)}
                        className="gap-1"
                      >
                        {rating === 0 ? 'All' : (
                          <>
                            {rating}+ <Star className="h-3 w-3 fill-current" />
                          </>
                        )}
                      </Button>
                    ))}
                  </div>
                </div>

                {/* Clear Filters */}
                <div className="flex items-end">
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setPriceRange([0, maxPrice]);
                      setMinRating(0);
                      setInStockOnly(false);
                    }}
                  >
                    Clear Filters
                  </Button>
                </div>
              </div>
            </motion.div>
          )}

          {/* Product Grid */}
          {productsLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 lg:gap-6">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="space-y-4">
                  <Skeleton className="aspect-square rounded-xl" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              ))}
            </div>
          ) : filteredProducts.length > 0 ? (
            <div
              className={cn(
                'grid gap-4 lg:gap-6',
                gridCols === 3
                  ? 'grid-cols-2 lg:grid-cols-3'
                  : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4'
              )}
            >
              {filteredProducts.map((product, index) => (
                <ProductCard key={product.id} product={product} index={index} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <p className="text-muted-foreground text-lg">
                No products found in this category.
              </p>
            </div>
          )}
        </div>
      </section>
    </Layout>
  );
};

export default Category;
