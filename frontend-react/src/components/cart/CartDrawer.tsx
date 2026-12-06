import React, { useState } from 'react';
import { useCart } from '../../context/CartContext';
import { CurrencyDisplay } from '../common/CurrencyDisplay';
import { checkoutService } from '../../services/checkoutService';
import { useToast } from '../../context/ToastContext';

interface CartDrawerProps {
  onProceedToCheckout?: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ onProceedToCheckout }) => {
  const {
    items,
    totalItems,
    subtotalNgn,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    removeItem,
    clearCart,
    freeShippingThreshold,
    freeShippingProgress,
    remainingForFreeShipping,
  } = useCart();

  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [promoDiscount, setPromoDiscount] = useState<number>(0);
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [isApplyingPromo, setIsApplyingPromo] = useState<boolean>(false);

  const { showToast } = useToast();

  if (!isCartOpen) return null;

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoCodeInput.trim()) return;
    setIsApplyingPromo(true);
    try {
      const res = await checkoutService.applyPromo(promoCodeInput.trim(), subtotalNgn);
      setPromoDiscount(res.discount_amount_ngn);
      setAppliedPromo(res.promo_code);
      showToast(`Promo "${res.promo_code}" applied! Saved ₦${res.discount_amount_ngn.toLocaleString()}`, 'success', 'Coupon Applied');
    } catch (err: any) {
      showToast(err.message || 'Invalid promo code', 'error');
    } finally {
      setIsApplyingPromo(false);
    }
  };

  const finalTotal = Math.max(0, subtotalNgn - promoDiscount);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={() => setIsCartOpen(false)}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col">
          
          {/* Header */}
          <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
            <div>
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <span>Shopping Cart</span>
                <span className="px-2 py-0.5 rounded-full bg-brand-100 text-brand-800 text-[11px] font-black">
                  {totalItems} items
                </span>
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">Verified Nigerian clinical equipment</p>
            </div>
            <button
              onClick={() => setIsCartOpen(false)}
              className="w-8 h-8 rounded-full bg-white text-slate-400 hover:text-slate-700 flex items-center justify-center border border-slate-200 transition-colors"
            >
              &times;
            </button>
          </div>

          {/* Free Shipping Progress Bar (BR-03) */}
          <div className="p-4 bg-emerald-50/80 border-b border-emerald-100 text-xs">
            <div className="flex items-center justify-between mb-1.5 font-bold">
              <span className="text-emerald-950 flex items-center gap-1.5">
                <span>🚚</span>
                {remainingForFreeShipping === 0
                  ? 'Complimentary Lagos Delivery Unlocked!'
                  : `Add ₦${remainingForFreeShipping.toLocaleString()} for Free Lagos Delivery`}
              </span>
              <span className="text-emerald-700 text-[11px]">{Math.round(freeShippingProgress)}%</span>
            </div>
            <div className="w-full bg-emerald-200/60 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-emerald-600 h-full rounded-full transition-all duration-500"
                style={{ width: `${freeShippingProgress}%` }}
              />
            </div>
          </div>

          {/* Cart Item List */}
          <div className="flex-1 overflow-y-auto p-6 divide-y divide-slate-100">
            {items.length === 0 ? (
              <div className="text-center py-20 text-slate-400">
                <div className="w-16 h-16 rounded-3xl bg-slate-50 text-slate-300 flex items-center justify-center mx-auto mb-4 text-2xl">
                  🛒
                </div>
                <p className="text-sm font-bold text-slate-700">Your shopping cart is empty</p>
                <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
                  Discover medical percussion guns, heated massage wraps, and commercial fitness machines.
                </p>
                <button
                  onClick={() => setIsCartOpen(false)}
                  className="mt-6 px-5 py-2.5 rounded-xl bg-brand-800 text-white font-bold text-xs"
                >
                  Explore Catalog
                </button>
              </div>
            ) : (
              items.map((item) => (
                <div key={item.id} className="py-4 flex gap-4 items-start">
                  <img
                    src={item.image_url || 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=200&q=80'}
                    alt={item.product_name}
                    className="w-16 h-16 object-cover rounded-2xl bg-slate-50 shrink-0 border border-slate-100"
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-black text-slate-900 truncate">{item.product_name}</h4>
                    <p className="text-[11px] text-slate-500 font-medium">{item.variant_name}</p>
                    <p className="text-[10px] text-slate-400 font-mono mt-0.5">SKU: {item.sku}</p>

                    <div className="flex items-center justify-between mt-3">
                      {/* Quantity Controls */}
                      <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden bg-slate-50">
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="w-7 h-7 flex items-center justify-center text-slate-600 hover:bg-slate-200 transition-colors font-bold text-sm"
                        >
                          -
                        </button>
                        <span className="w-8 text-center text-xs font-black text-slate-900">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          disabled={item.quantity >= item.available_stock}
                          className="w-7 h-7 flex items-center justify-center text-slate-600 hover:bg-slate-200 transition-colors font-bold text-sm disabled:opacity-30 disabled:cursor-not-allowed"
                          title={item.quantity >= item.available_stock ? 'Max available stock reached' : ''}
                        >
                          +
                        </button>
                      </div>

                      <div className="text-right">
                        <CurrencyDisplay amount={item.line_total_ngn} className="text-xs font-black text-slate-900 block" />
                        <span className="text-[9px] text-slate-400">
                          <CurrencyDisplay amount={item.unit_price_ngn} /> each
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => removeItem(item.id)}
                    className="text-slate-300 hover:text-rose-500 transition-colors text-base p-1"
                    title="Remove item"
                  >
                    &times;
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Footer & Checkout Summary */}
          {items.length > 0 && (
            <div className="p-6 border-t border-slate-100 bg-slate-50/80 space-y-4">
              
              {/* Promo Code Input */}
              <form onSubmit={handleApplyPromo} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Promo Code (e.g. RECOVERY10)"
                  value={promoCodeInput}
                  onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                  className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono uppercase text-slate-900 placeholder-slate-400 flex-1 focus:outline-none focus:ring-1 focus:ring-brand-600"
                />
                <button
                  type="submit"
                  disabled={isApplyingPromo || !promoCodeInput.trim()}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs disabled:opacity-40"
                >
                  {isApplyingPromo ? 'Applying...' : 'Apply'}
                </button>
              </form>

              {appliedPromo && (
                <div className="flex items-center justify-between text-xs text-emerald-800 bg-emerald-50 p-2 rounded-xl border border-emerald-200">
                  <span className="font-bold">Code applied: {appliedPromo}</span>
                  <span className="font-black">- <CurrencyDisplay amount={promoDiscount} /></span>
                </div>
              )}

              {/* Cost Breakdown */}
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal:</span>
                  <CurrencyDisplay amount={subtotalNgn} className="font-bold text-slate-900" />
                </div>
                {promoDiscount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Promotional Discount:</span>
                    <span>- <CurrencyDisplay amount={promoDiscount} /></span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Shipping:</span>
                  <span className="text-slate-500 font-medium">Calculated at checkout</span>
                </div>
                <div className="flex justify-between text-base font-black text-slate-900 pt-2 border-t border-slate-200">
                  <span>Estimated Total:</span>
                  <CurrencyDisplay amount={finalTotal} className="text-brand-900" />
                </div>
              </div>

              {/* Checkout CTA */}
              <button
                onClick={() => {
                  setIsCartOpen(false);
                  if (onProceedToCheckout) {
                    onProceedToCheckout();
                  } else {
                    window.location.href = '/checkout';
                  }
                }}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-brand-900 via-brand-800 to-brand-700 hover:from-brand-950 hover:to-brand-800 text-white font-bold text-xs shadow-lg shadow-brand-900/20 transition-all flex items-center justify-center gap-2"
              >
                <span>Proceed to Secure Checkout</span>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </button>

              <button
                onClick={clearCart}
                className="w-full text-center text-[11px] font-bold text-slate-400 hover:text-rose-500 transition-colors"
              >
                Clear Shopping Cart
              </button>

            </div>
          )}

        </div>
      </div>
    </div>
  );
};

