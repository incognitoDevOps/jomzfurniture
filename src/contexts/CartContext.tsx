import React, { createContext, useContext, useState, useEffect } from 'react';
import { Product, CartItem } from '@/lib/data';

// Extended cart item to support variants
export interface CartItemWithVariant extends CartItem {
  selectedVariant?: {
    id: string;
    name: string;
    price: number;
  };
}

interface CartContextType {
  items: CartItemWithVariant[];
  addToCart: (product: Product, quantity?: number, color?: string, variant?: { id: string; name: string; price: number }) => void;
  removeFromCart: (productId: string, variantId?: string) => void;
  updateQuantity: (productId: string, quantity: number, variantId?: string) => void;
  clearCart: () => void;
  totalItems: number;
  totalPrice: number;
  isPreorder: boolean;
  setIsPreorder: (value: boolean) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItemWithVariant[]>(() => {
    const saved = localStorage.getItem('cart');
    return saved ? JSON.parse(saved) : [];
  });
  const [isPreorder, setIsPreorder] = useState(false);

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(items));
  }, [items]);

  // Reset preorder flag when cart is cleared
  const clearCart = () => {
    setItems([]);
    setIsPreorder(false);
  };

  const addToCart = (product: Product, quantity = 1, color?: string, variant?: { id: string; name: string; price: number }) => {
    setItems((prev) => {
      // Match by product id, color, AND variant
      const existing = prev.find(
        (item) => 
          item.product.id === product.id && 
          item.selectedColor === color &&
          item.selectedVariant?.id === variant?.id
      );
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id && 
          item.selectedColor === color &&
          item.selectedVariant?.id === variant?.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { product, quantity, selectedColor: color, selectedVariant: variant }];
    });
  };

  const removeFromCart = (productId: string, variantId?: string) => {
    setItems((prev) => prev.filter((item) => 
      !(item.product.id === productId && item.selectedVariant?.id === variantId)
    ));
  };

  const updateQuantity = (productId: string, quantity: number, variantId?: string) => {
    if (quantity <= 0) {
      removeFromCart(productId, variantId);
      return;
    }
    setItems((prev) =>
      prev.map((item) =>
        item.product.id === productId && item.selectedVariant?.id === variantId 
          ? { ...item, quantity } 
          : item
      )
    );
  };

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  // Use variant price if available, otherwise product price
  const totalPrice = items.reduce(
    (sum, item) => sum + (item.selectedVariant?.price || item.product.price) * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalItems,
        totalPrice,
        isPreorder,
        setIsPreorder,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
