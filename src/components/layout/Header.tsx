import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag, Menu, X, Search, User, ChevronDown, LayoutDashboard, LogIn } from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { useSettings } from '@/contexts/SettingsContext';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { formatPrice } from '@/lib/formatters';
import { useCategoriesWithSubcategories } from '@/hooks/useCategories';

interface SearchResult {
  id: string;
  name: string;
  slug: string;
  price: number;
  images: string[] | null;
}

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  
  const { totalItems } = useCart();
  const { user, isAdmin } = useAuth();
  const { settings } = useSettings();
  const { data: dbCategories = [] } = useCategoriesWithSubcategories();
  const navigate = useNavigate();

  // Close search when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setSearchQuery('');
        setSearchResults([]);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Real-time search for products
  useEffect(() => {
    const searchProducts = async () => {
      if (searchQuery.trim().length < 2) {
        setSearchResults([]);
        return;
      }

      setIsSearching(true);
      try {
        const { data, error } = await supabase
          .from('products')
          .select('id, name, slug, price, images')
          .eq('is_active', true)
          .ilike('name', `%${searchQuery}%`)
          .limit(6);

        if (error) throw error;
        setSearchResults(data || []);
      } catch (error) {
        console.error('Search error:', error);
      } finally {
        setIsSearching(false);
      }
    };

    const debounce = setTimeout(searchProducts, 300);
    return () => clearTimeout(debounce);
  }, [searchQuery]);

  // Fuzzy match function for categories
  const findMatchingCategory = (query: string) => {
    const normalizedQuery = query.toLowerCase().trim();
    
    // First try exact match
    for (const cat of dbCategories) {
      if (cat.name.toLowerCase() === normalizedQuery || cat.slug === normalizedQuery) {
        return { type: 'category', slug: cat.slug };
      }
      for (const sub of cat.subcategories || []) {
        if (sub.name.toLowerCase() === normalizedQuery || sub.slug === normalizedQuery) {
          return { type: 'subcategory', categorySlug: cat.slug, slug: sub.slug };
        }
      }
    }
    
    // Fuzzy match - find categories/subcategories that contain the query
    for (const cat of dbCategories) {
      if (cat.name.toLowerCase().includes(normalizedQuery) || normalizedQuery.includes(cat.name.toLowerCase().substring(0, 3))) {
        return { type: 'category', slug: cat.slug };
      }
      for (const sub of cat.subcategories || []) {
        if (sub.name.toLowerCase().includes(normalizedQuery) || normalizedQuery.includes(sub.name.toLowerCase().substring(0, 3))) {
          return { type: 'subcategory', categorySlug: cat.slug, slug: sub.slug };
        }
      }
    }
    
    // Check for common misspellings and partial matches
    const commonMappings: Record<string, string> = {
      'char': 'living-room', // chairs -> living room
      'chai': 'dining-room', // chairs
      'sofa': 'living-room',
      'bed': 'bedroom',
      'desk': 'office',
      'tabl': 'dining-room', // table
      'ward': 'bedroom', // wardrobe
      'outd': 'outdoor', // outdoor
    };
    
    for (const [key, categorySlug] of Object.entries(commonMappings)) {
      if (normalizedQuery.includes(key)) {
        return { type: 'category', slug: categorySlug };
      }
    }
    
    return null;
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      e.preventDefault();
      
      // If there are product results, go to first product
      if (searchResults.length > 0) {
        handleSearchClick(searchResults[0].slug);
        return;
      }
      
      // Try to find matching category
      const match = findMatchingCategory(searchQuery);
      if (match) {
        if (match.type === 'subcategory') {
          navigate(`/category/${match.categorySlug}/${match.slug}`);
        } else {
          navigate(`/category/${match.slug}`);
        }
        setSearchQuery('');
        setSearchResults([]);
        setIsMenuOpen(false);
      }
    }
  };

  const handleSearchClick = (slug: string) => {
    setSearchQuery('');
    setSearchResults([]);
    navigate(`/product/${slug}`);
  };

  return (
    <header className="sticky top-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border">
      {/* Top Bar */}
      <div className="bg-primary text-primary-foreground text-center py-2 text-sm">
        Free delivery on orders over KSh {parseInt(settings.free_delivery_threshold || '50000').toLocaleString()} | Pay on delivery available
      </div>

      {/* Main Header */}
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16 lg:h-20">
          {/* Mobile Menu Button */}
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </Button>

          {/* Logo */}
          <Link to="/" className="flex items-center">
            {settings.logo_url ? (
              <img 
                src={settings.logo_url} 
                alt={settings.store_name || 'Morara Home Furniture'} 
                className="h-10 lg:h-14 w-auto object-contain"
              />
            ) : (
              <h1 className="text-xl lg:text-2xl font-heading font-bold text-foreground tracking-tight">
                {settings.store_name || 'Morara Home Furniture'}
              </h1>
            )}
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center space-x-6">
            {dbCategories.map((category) => (
              <div
                key={category.id}
                className="relative group"
                onMouseEnter={() => setActiveCategory(category.id)}
                onMouseLeave={() => setActiveCategory(null)}
              >
                <Link
                  to={`/category/${category.slug}`}
                  className="flex items-center gap-1 py-6 text-sm font-medium text-foreground hover:text-primary transition-colors"
                >
                  {category.name}
                  {category.subcategories && category.subcategories.length > 0 && (
                    <ChevronDown className="h-4 w-4 transition-transform group-hover:rotate-180" />
                  )}
                </Link>

                <AnimatePresence>
                  {activeCategory === category.id && category.subcategories && category.subcategories.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      transition={{ duration: 0.2 }}
                      className="absolute top-full left-0 bg-background border border-border rounded-lg shadow-elevated p-4 min-w-[200px]"
                    >
                      {category.subcategories.map((sub) => (
                        <Link
                          key={sub.id}
                          to={`/category/${category.slug}/${sub.slug}`}
                          className="block py-2 px-3 text-sm text-muted-foreground hover:text-foreground hover:bg-muted rounded-md transition-colors"
                        >
                          {sub.name}
                        </Link>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </nav>

          {/* Desktop Search Bar */}
          <div ref={searchRef} className="hidden lg:block relative flex-1 max-w-xs xl:max-w-sm mx-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                className="pl-9 w-full"
              />
            </div>

            <AnimatePresence>
              {searchQuery.trim().length >= 2 && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  className="absolute left-0 right-0 top-full mt-1 bg-background border border-border rounded-lg shadow-elevated overflow-hidden z-50"
                >
                  <div className="max-h-80 overflow-y-auto">
                    {isSearching ? (
                      <div className="p-4 text-center text-muted-foreground">
                        Searching...
                      </div>
                    ) : searchResults.length > 0 ? (
                      <div className="py-1">
                        {searchResults.map((product) => (
                          <button
                            key={product.id}
                            onClick={() => handleSearchClick(product.slug)}
                            className="w-full flex items-center gap-3 px-3 py-2 hover:bg-muted transition-colors text-left"
                          >
                            <div className="w-10 h-10 rounded-md bg-muted overflow-hidden flex-shrink-0">
                              <img
                                src={product.images?.[0] || '/placeholder.svg'}
                                alt={product.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-foreground text-sm line-clamp-1">
                                {product.name}
                              </p>
                              <p className="text-primary text-sm font-semibold">
                                {formatPrice(product.price)}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="p-4 text-center text-muted-foreground">
                        <p className="text-sm">No products found</p>
                        <p className="text-xs mt-1">Press Enter to search categories</p>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Actions */}
          <div className="flex items-center space-x-2 lg:space-x-3">

            {/* Theme Toggle */}
            <ThemeToggle />

            {/* Admin Button - Only show if user is admin */}
            {isAdmin && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate('/admin')}
                className="hidden lg:flex"
                title="Admin Dashboard"
              >
                <LayoutDashboard className="h-5 w-5" />
              </Button>
            )}

            {/* User Account */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(user ? '/account' : '/auth')}
              className="hidden lg:flex"
              title={user ? 'My Account' : 'Sign In'}
            >
              {user ? <User className="h-5 w-5" /> : <LogIn className="h-5 w-5" />}
            </Button>

            {/* Cart */}
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              onClick={() => navigate('/cart')}
            >
              <ShoppingBag className="h-5 w-5" />
              {totalItems > 0 && (
                <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                  {totalItems}
                </span>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden bg-background border-t border-border overflow-hidden"
          >
            <nav className="container mx-auto px-4 py-4">
              {/* Mobile Search */}
              <div className="mb-4">
                <Input
                  type="text"
                  placeholder="Search products or categories..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  className="w-full"
                />
                {searchQuery.trim().length >= 2 && searchResults.length > 0 && (
                  <div className="mt-2 bg-muted rounded-lg p-2 space-y-2">
                    {searchResults.map((product) => (
                      <button
                        key={product.id}
                        onClick={() => {
                          handleSearchClick(product.slug);
                          setIsMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-3 p-2 hover:bg-background rounded-md transition-colors text-left"
                      >
                        <div className="w-10 h-10 rounded bg-background overflow-hidden">
                          <img
                            src={product.images?.[0] || '/placeholder.svg'}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div>
                          <p className="font-medium text-foreground text-sm">{product.name}</p>
                          <p className="text-primary text-sm">{formatPrice(product.price)}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {dbCategories.map((category) => (
                <div key={category.id} className="py-2">
                  <Link
                    to={`/category/${category.slug}`}
                    className="block text-lg font-medium text-foreground py-2"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    {category.name}
                  </Link>
                  {category.subcategories && category.subcategories.length > 0 && (
                    <div className="pl-4 space-y-1">
                      {category.subcategories.map((sub) => (
                        <Link
                          key={sub.id}
                          to={`/category/${category.slug}/${sub.slug}`}
                          className="block py-1 text-sm text-muted-foreground"
                          onClick={() => setIsMenuOpen(false)}
                        >
                          {sub.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              <div className="pt-4 border-t border-border mt-4 space-y-2">
                {user ? (
                  <>
                    <Link
                      to="/account"
                      className="block py-2 text-sm font-medium text-foreground"
                      onClick={() => setIsMenuOpen(false)}
                    >
                      My Account
                    </Link>
                    {isAdmin && (
                      <Link
                        to="/admin"
                        className="block py-2 text-sm font-medium text-foreground"
                        onClick={() => setIsMenuOpen(false)}
                      >
                        Admin Dashboard
                      </Link>
                    )}
                  </>
                ) : (
                  <Link
                    to="/auth"
                    className="block py-2 text-sm font-medium text-foreground"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    Sign In
                  </Link>
                )}
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Header;
