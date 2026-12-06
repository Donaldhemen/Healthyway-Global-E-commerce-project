import React from 'react';
import { ProductCard as ProductCardType } from '../../types';
import { CurrencyDisplay } from '../common/CurrencyDisplay';
import { RatingStars } from '../common/RatingStars';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';

interface ProductCardProps {
  product: ProductCardType;
  onSelect?: (product: ProductCardType) => void;
  onCompareToggle?: (productId: string) => void;
  isCompared?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onSelect,
  onCompareToggle,
  isCompared = false,
}) => {
  const { addItem } = useCart();
  const { isSaved, toggleWishlist } = useWishlist();

  const saved = isSaved(product.id);
  const discountPercent = product.price_max > product.price_min 
    ? Math.round(((product.price_max - product.price_min) / product.price_max) * 100) 
    : 0;

  const handleQuickAdd = async (e: React.MouseEvent) => {
    e.stopPropagation();
    // Default to the product's primary variant
    // In our backend schema, addItem accepts variant_id or we open PDP if multiple variants
    if (onSelect) {
      onSelect(product);
    } else {
      window.location.href = `/products/${product.slug}`;
    }
  };

  const handleCardClick = () => {
    if (onSelect) {
      onSelect(product);
    } else {
      window.location.href = `/products/${product.slug}`;
    }
  };

  return (
    <div
      onClick={handleCardClick}
      className="group relative bg-white rounded-3xl border border-slate-100 p-3.5 flex flex-col justify-between shadow-subtle hover:shadow-premium hover:border-brand-200 transition-all duration-300 cursor-pointer"
    >
      {/* Top Badges & Actions */}
      <div className="relative aspect-square w-full rounded-2xl bg-slate-50 overflow-hidden mb-3">
        {/* Product Image */}
        <img
          src={product.primary_image || 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=600&q=80'}
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />

        {/* Top Left Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5 z-10">
          {product.is_featured && (
            <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-brand-900 text-emerald-300 shadow-sm">
              Featured
            </span>
          )}
          {product.warranty_months > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/90 backdrop-blur-sm text-slate-700 shadow-sm border border-slate-100">
              🛡️ {product.warranty_months}M Warranty
            </span>
          )}
          {product.price_min >= 250000 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-900 shadow-sm">
              🚚 Free Lagos Delivery
            </span>
          )}
        </div>

        {/* Top Right Wishlist & Compare Buttons */}
        <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5 z-10">
          <button
            onClick={(e) => {
              e.stopPropagation();
              toggleWishlist(product.id, product.name);
            }}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors shadow-sm ${
              saved ? 'bg-rose-50 text-rose-500' : 'bg-white/90 text-slate-400 hover:text-rose-500 hover:bg-white'
            }`}
            aria-label="Save to wishlist"
          >
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
            </svg>
          </button>

          {onCompareToggle && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onCompareToggle(product.id);
              }}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors shadow-sm ${
                isCompared ? 'bg-brand-700 text-white' : 'bg-white/90 text-slate-500 hover:text-brand-700 hover:bg-white'
              }`}
              title="Compare Specifications"
              aria-label="Compare specifications"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </button>
          )}
        </div>

        {/* Stock Status Pill */}
        {!product.in_stock && (
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center">
            <span className="bg-slate-950 text-white text-xs font-black px-3 py-1.5 rounded-full uppercase tracking-wider">
              Awaiting Stock
            </span>
          </div>
        )}
      </div>

      {/* Info Content */}
      <div className="flex-1 flex flex-col justify-between">
        <div>
          {/* Brand & Category */}
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 mb-1">
            <span className="uppercase tracking-wider text-brand-600">{product.brand_name || 'HealthyWay'}</span>
            <RatingStars rating={product.rating_average} count={product.review_count} size="sm" />
          </div>

          {/* Title */}
          <h4 className="text-xs font-extrabold text-slate-900 line-clamp-2 leading-relaxed mb-2 group-hover:text-brand-700 transition-colors">
            {product.name}
          </h4>

          {/* Short description */}
          {product.short_description && (
            <p className="text-[11px] text-slate-500 line-clamp-2 mb-3 leading-normal font-medium">
              {product.short_description}
            </p>
          )}
        </div>

        {/* Price & Action Button */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between mt-auto">
          <div>
            <div className="flex items-baseline gap-1.5">
              <CurrencyDisplay amount={product.price_min} className="text-sm font-black text-slate-900" />
              {product.price_max > product.price_min && (
                <span className="text-[10px] text-slate-400 font-semibold">
                  - <CurrencyDisplay amount={product.price_max} className="text-xs font-bold text-slate-700" />
                </span>
              )}
            </div>
            <span className="text-[9px] font-bold text-emerald-600 block">Verified Nigerian Stock</span>
          </div>

          <button
            onClick={handleQuickAdd}
            className="px-3 py-1.5 rounded-xl bg-brand-800 hover:bg-brand-900 text-white font-bold text-xs shadow-sm hover:shadow transition-all flex items-center gap-1.5"
          >
            <span>View</span>
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

      </div>
    </div>
  );
};

