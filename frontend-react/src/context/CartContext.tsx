import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { cartService } from '../services/cartService';
import { CartResponse, CartItem } from '../types';
import { useToast } from './ToastContext';

interface CartContextType {
  cart: CartResponse | null;
  items: CartItem[];
  totalItems: number;
  subtotalNgn: number;
  isLoading: boolean;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addItem: (productVariantId: string, quantity?: number, productName?: string) => Promise<boolean>;
  updateQuantity: (itemId: string, quantity: number) => Promise<boolean>;
  removeItem: (itemId: string) => Promise<boolean>;
  clearCart: () => Promise<boolean>;
  refreshCart: () => Promise<void>;
  freeShippingThreshold: number;
  freeShippingProgress: number;
  remainingForFreeShipping: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cart, setCart] = useState<CartResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);

  const { showToast } = useToast();
  const freeShippingThreshold = 250000; // ₦250,000 for complimentary Lagos shipping (BR-03)

  const refreshCart = useCallback(async () => {
    try {
      const res = await cartService.getCart();
      setCart(res);
    } catch {
      // Ignore initial guest fetch if offline
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const items = cart?.items || [];
  const totalItems = cart?.total_items || 0;
  const subtotalNgn = cart?.subtotal_ngn || 0;

  const freeShippingProgress = Math.min(100, (subtotalNgn / freeShippingThreshold) * 100);
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotalNgn);

  const addItem = async (productVariantId: string, quantity: number = 1, productName?: string): Promise<boolean> => {
    try {
      const res = await cartService.addItem(productVariantId, quantity);
      setCart(res);
      showToast(
        productName ? `Added ${quantity}x "${productName}" to your cart.` : `Item added to cart.`,
        'success',
        'Cart Updated'
      );
      setIsCartOpen(true);
      return true;
    } catch (err: any) {
      showToast(err.message || 'Could not add item to cart', 'error', 'Stock Boundary Notice');
      return false;
    }
  };

  const updateQuantity = async (itemId: string, quantity: number): Promise<boolean> => {
    if (quantity <= 0) {
      return removeItem(itemId);
    }
    try {
      const res = await cartService.updateItem(itemId, quantity);
      setCart(res);
      return true;
    } catch (err: any) {
      showToast(err.message || 'Could not update item quantity', 'error');
      return false;
    }
  };

  const removeItem = async (itemId: string): Promise<boolean> => {
    try {
      const res = await cartService.removeItem(itemId);
      setCart(res);
      showToast('Item removed from cart.', 'info');
      return true;
    } catch (err: any) {
      showToast(err.message || 'Could not remove item', 'error');
      return false;
    }
  };

  const clearCart = async (): Promise<boolean> => {
    try {
      const res = await cartService.clearCart();
      setCart(res);
      showToast('Your shopping cart has been cleared.', 'info');
      return true;
    } catch (err: any) {
      showToast(err.message || 'Could not clear cart', 'error');
      return false;
    }
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        items,
        totalItems,
        subtotalNgn,
        isLoading,
        isCartOpen,
        setIsCartOpen,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        refreshCart,
        freeShippingThreshold,
        freeShippingProgress,
        remainingForFreeShipping,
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

