import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authService } from '../services/authService';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

interface WishlistContextType {
  wishlistIds: string[];
  totalSaved: number;
  isSaved: (productId: string) => boolean;
  toggleWishlist: (productId: string, productName?: string) => Promise<boolean>;
  wishlistProducts: any[];
  loadWishlist: () => Promise<void>;
  isWishlistOpen: boolean;
  setIsWishlistOpen: (open: boolean) => void;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export const WishlistProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('hwg_guest_wishlist');
    return saved ? JSON.parse(saved) : [];
  });
  const [wishlistProducts, setWishlistProducts] = useState<any[]>([]);
  const [isWishlistOpen, setIsWishlistOpen] = useState<boolean>(false);

  const { isAuthenticated, openAuthModal } = useAuth();
  const { showToast } = useToast();

  const loadWishlist = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const items = await authService.getWishlist();
      setWishlistProducts(items);
      setWishlistIds(items.map((i: any) => i.id));
    } catch {
      // Ignore
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadWishlist();
  }, [loadWishlist]);

  const isSaved = (productId: string): boolean => {
    return wishlistIds.includes(productId);
  };

  const toggleWishlist = async (productId: string, productName?: string): Promise<boolean> => {
    if (!isAuthenticated) {
      // Save locally in guest storage and encourage login
      let updated: string[];
      let savedNow: boolean;
      if (wishlistIds.includes(productId)) {
        updated = wishlistIds.filter((id) => id !== productId);
        savedNow = false;
        showToast(productName ? `Removed "${productName}" from saved items.` : 'Removed from saved items.', 'info');
      } else {
        updated = [...wishlistIds, productId];
        savedNow = true;
        showToast(
          productName ? `Saved "${productName}" to wishlist!` : 'Item saved to wishlist!',
          'success',
          'Wishlist Updated'
        );
      }
      setWishlistIds(updated);
      localStorage.setItem('hwg_guest_wishlist', JSON.stringify(updated));
      return savedNow;
    }

    try {
      const res = await authService.toggleWishlist(productId);
      if (res.is_saved) {
        setWishlistIds((prev) => [...prev, productId]);
        showToast(productName ? `Saved "${productName}" to your account wishlist!` : 'Saved to wishlist!', 'success');
      } else {
        setWishlistIds((prev) => prev.filter((id) => id !== productId));
        showToast(productName ? `Removed "${productName}" from wishlist.` : 'Removed from wishlist.', 'info');
      }
      await loadWishlist();
      return res.is_saved;
    } catch (err: any) {
      showToast(err.message || 'Could not update wishlist', 'error');
      return false;
    }
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlistIds,
        totalSaved: wishlistIds.length,
        isSaved,
        toggleWishlist,
        wishlistProducts,
        loadWishlist,
        isWishlistOpen,
        setIsWishlistOpen,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return context;
};

