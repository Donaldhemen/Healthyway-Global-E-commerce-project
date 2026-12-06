import React, { useEffect, useState } from 'react';
import { catalogService } from '../services/catalogService';
import { ProductDetail, ProductVariant, Review } from '../types';
import { CurrencyDisplay } from '../components/common/CurrencyDisplay';
import { RatingStars } from "../components/common/RatingStars";
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';

interface ProductDetailsPageProps {
  slug: string;
  onBackToShop?: () => void;
  onCompareToggle?: (productId: string) => void;
  isCompared?: boolean;
}

export const ProductDetailsPage: React.FC<ProductDetailsPageProps> = ({
  slug,
  onBackToShop,
  onCompareToggle,
  isCompared = false,
}) => {
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [activeImage, setActiveImage] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Review form state
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewTitle, setReviewTitle] = useState<string>('');
  const [reviewComment, setReviewComment] = useState<string>('');
  const [isSubmittingReview, setIsSubmittingReview] = useState<boolean>(false);

  const { addItem } = useCart();
  const { isSaved, toggleWishlist } = useWishlist();
  const { showToast } = useToast();

  useEffect(() => {
    if (!slug) return;
    setIsLoading(true);
    catalogService
      .getProductBySlug(slug)
      .then((data) => {
        setProduct(data);
        if (data.variants && data.variants.length > 0) {
          setSelectedVariant(data.variants[0]);
        }
        if (data.images && data.images.length > 0) {
          setActiveImage(data.images[0].image_url);
        }

        // Store in recently viewed (FR-DISC-05)
        try {
          const stored = localStorage.getItem('hwg_recently_viewed');
          let slugs: string[] = stored ? JSON.parse(stored) : [];
          slugs = [data.slug, ...slugs.filter((s) => s !== data.slug)].slice(0, 8);
          localStorage.setItem('hwg_recently_viewed', JSON.stringify(slugs));
        } catch {
          // Ignore
        }
      })
      .catch((err) => {
        showToast(err.message || 'Product not found', 'error');
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [slug, showToast]);

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center text-slate-500">
        <div className="w-10 h-10 border-4 border-brand-700 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="font-bold text-xs">Loading clinical product specifications...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <h2 className="text-xl font-bold text-slate-900 mb-2">Product Not Found</h2>
        <p className="text-xs text-slate-500 mb-4">The requested wellness device could not be located in the catalog.</p>
        <button
          onClick={onBackToShop || (() => (window.location.href = '/shop'))}
          className="px-6 py-2.5 rounded-xl bg-brand-800 text-white font-bold text-xs"
        >
          Return to Catalogue
        </button>
      </div>
    );
  }

  const saved = isSaved(product.id);
  const inStock = selectedVariant ? selectedVariant.available_stock > 0 : false;
  const isHeavyEquipment = (selectedVariant?.weight_kg || 0) >= 75; // BR-05 rule

  const handleAddToCart = async () => {
    if (!selectedVariant) return;
    await addItem(selectedVariant.id, quantity, product.name);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;
    setIsSubmittingReview(true);
    try {
      const newRev = await catalogService.submitReview(product.id, {
        rating: reviewRating,
        title: reviewTitle.trim() || undefined,
        comment: reviewComment.trim(),
      });
      showToast('Thank you! Your verified purchase review is now live.', 'success', 'Review Submitted');
      setProduct((prev) => (prev ? { ...prev, reviews: [newRev, ...prev.reviews] } : null));
      setReviewTitle('');
      setReviewComment('');
    } catch (err: any) {
      showToast(err.message || 'Failed to submit review', 'error');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">

      {/* Breadcrumb Navigation */}
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <a href="/" className="hover:text-slate-900">Home</a>
        <span>/</span>
        <a href="/shop" className="hover:text-slate-900">Equipment</a>
        <span>/</span>
        <a href={`/category/${product.category.slug}`} className="hover:text-slate-900">{product.category.name}</a>
        <span>/</span>
        <span className="text-slate-900 font-bold truncate max-w-xs">{product.name}</span>
      </div>

      {/* Main PDP Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">

        {/* Left: Gallery (5 cols) */}
        <div className="lg:col-span-6 space-y-4">
          <div className="aspect-square rounded-3xl bg-slate-50 border border-slate-100 overflow-hidden shadow-subtle relative">
            <img
              src={activeImage || product.images[0]?.image_url || 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=800&q=80'}
              alt={product.name}
              className="w-full h-full object-cover"
            />
            {product.warranty_months > 0 && (
              <span className="absolute top-4 left-4 px-3 py-1 rounded-full text-xs font-bold bg-white/90 backdrop-blur-sm text-slate-800 border border-slate-200 shadow-sm">
                🛡️ {product.warranty_months}-Month Local Nigerian Warranty
              </span>
            )}
          </div>

          {/* Thumbnail Gallery */}
          {product.images && product.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {product.images.map((img) => (
                <button
                  key={img.id}
                  onClick={() => setActiveImage(img.image_url)}
                  className={`w-20 h-20 rounded-2xl overflow-hidden border-2 shrink-0 transition-all ${activeImage === img.image_url ? 'border-brand-700 ring-2 ring-brand-700/20' : 'border-slate-200 opacity-70 hover:opacity-100'
                    }`}
                >
                  <img src={img.image_url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* Heavy Equipment Assembly Notice (BR-05) */}
          {isHeavyEquipment && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 flex items-start gap-3 text-xs">
              <span className="text-xl">🔧</span>
              <div>
                <p className="font-extrabold text-sm">Complimentary Professional Technician Assembly</p>
                <p className="text-amber-800 leading-relaxed mt-0.5">
                  This treadmill weighs over 75kg. Our certified engineers will assemble, calibrate, and verify electrical grounding at your residence in Lagos or Abuja free of charge.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Right: Product Buy Box & Specs (7 cols) */}
        <div className="lg:col-span-6 space-y-6">

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-black uppercase tracking-wider text-brand-600">
                {product.brand.name} • Origin: {product.brand.origin_country || 'Nigeria'}
              </span>
              <RatingStars rating={product.rating_average} count={product.review_count} size="md" />
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-snug">
              {product.name}
            </h1>

            {product.short_description && (
              <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed mt-3">
                {product.short_description}
              </p>
            )}
          </div>

          {/* Pricing Box */}
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
            <div className="flex items-baseline gap-3">
              <CurrencyDisplay
                amount={selectedVariant ? selectedVariant.price_ngn : 0}
                className="text-2xl sm:text-3xl font-black text-slate-900"
              />
              {selectedVariant?.compare_at_price_ngn && selectedVariant.compare_at_price_ngn > selectedVariant.price_ngn && (
                <span className="text-xs text-slate-400 line-through">
                  <CurrencyDisplay amount={selectedVariant.compare_at_price_ngn} />
                </span>
              )}
              {selectedVariant?.compare_at_price_ngn && (
                <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-rose-100 text-rose-800">
                  Save {Math.round(((selectedVariant.compare_at_price_ngn - selectedVariant.price_ngn) / selectedVariant.compare_at_price_ngn) * 100)}%
                </span>
              )}
            </div>

            <div className="flex items-center gap-4 text-xs font-semibold pt-1">
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full ${inStock ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${inStock ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                {inStock ? `In Stock (${selectedVariant?.available_stock} units at Ikeja Hub)` : 'Temporarily Out of Stock'}
              </span>
              {selectedVariant?.sku && (
                <span className="text-slate-400 font-mono text-[11px]">SKU: {selectedVariant.sku}</span>
              )}
            </div>
          </div>

          {/* Variant Selector */}
          {product.variants.length > 1 && (
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Select Model Edition / Attachments:
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {product.variants.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => {
                      setSelectedVariant(v);
                      setQuantity(1);
                    }}
                    className={`p-3 rounded-xl border text-left transition-all ${selectedVariant?.id === v.id
                      ? 'border-brand-700 bg-brand-50/70 ring-1 ring-brand-700 shadow-sm'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                  >
                    <p className="font-extrabold text-slate-900">{v.variant_name}</p>
                    <p className="text-[11px] font-black text-brand-700 mt-1">
                      <CurrencyDisplay amount={v.price_ngn} />
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity & Add to Cart Controls */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">

              {/* Spinner */}
              <div className="flex items-center border border-slate-200 rounded-2xl bg-slate-50 p-1">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-base hover:bg-slate-200 transition-colors"
                >
                  -
                </button>
                <span className="w-10 text-center font-black text-sm text-slate-900">{quantity}</span>
                <button
                  onClick={() => setQuantity((q) => Math.min(selectedVariant?.available_stock || 10, q + 1))}
                  disabled={quantity >= (selectedVariant?.available_stock || 1)}
                  className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-base hover:bg-slate-200 transition-colors disabled:opacity-30"
                >
                  +
                </button>
              </div>

              {/* Add to Cart CTA */}
              <button
                onClick={handleAddToCart}
                disabled={!inStock}
                className="flex-1 py-4 rounded-2xl bg-gradient-to-r from-brand-900 via-brand-800 to-brand-700 hover:from-brand-950 hover:to-brand-800 text-white font-extrabold text-xs shadow-lg shadow-brand-900/20 transition-all flex items-center justify-center gap-2 disabled:opacity-40"
              >
                <span>Add to Cart ({quantity})</span>
                <span>•</span>
                <CurrencyDisplay amount={(selectedVariant?.price_ngn || 0) * quantity} className="text-white" />
              </button>

              {/* Wishlist Button */}
              <button
                onClick={() => toggleWishlist(product.id, product.name)}
                className={`w-12 h-12 rounded-2xl border flex items-center justify-center transition-colors ${saved ? 'bg-rose-50 border-rose-200 text-rose-500' : 'bg-white border-slate-200 text-slate-400 hover:text-rose-500'
                  }`}
                title="Save to Wishlist"
                aria-label="Save to Wishlist"
              >
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                </svg>
              </button>

              {/* Compare Button */}
              {onCompareToggle && (
                <button
                  onClick={() => onCompareToggle(product.id)}
                  className={`w-12 h-12 rounded-2xl border flex items-center justify-center transition-colors ${isCompared ? 'bg-brand-800 border-brand-800 text-white' : 'bg-white border-slate-200 text-slate-500 hover:text-brand-800'
                    }`}
                  title="Compare Specs"
                  aria-label="Compare Specs"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </button>
              )}

            </div>

            <p className="text-[11px] text-slate-500 text-center font-medium">
              🔒 Real-time 15-minute stock lock placed during checkout initiation.
            </p>
          </div>

          {/* Delivery & Warranty Value Badges */}
          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs text-slate-700">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/60">
              <span className="font-bold block mb-0.5">🚚 GIG Logistics Route:</span>
              <span className="text-[11px] text-slate-500">1 - 2 Days (Lagos), 2 - 4 Days (Interstate)</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/60">
              <span className="font-bold block mb-0.5">🛡️ 7-Day RMA Policy:</span>
              <span className="text-[11px] text-slate-500">Hassle-free return on verified defect</span>
            </div>
          </div>

        </div>

      </div>

      {/* Description & Technical Specifications Matrix */}
      <div className="pt-8 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-10">

        {/* Full Clinical Description */}
        <div className="lg:col-span-7 space-y-4">
          <h3 className="text-lg font-black text-slate-900 tracking-tight">Clinical Description & Usage</h3>
          <div className="text-xs text-slate-700 leading-relaxed space-y-3 font-medium bg-white p-6 rounded-3xl border border-slate-100 shadow-subtle">
            <p>{product.full_description || product.short_description}</p>
          </div>
        </div>

        {/* Grouped Specs Table */}
        <div className="lg:col-span-5 space-y-4">
          <h3 className="text-lg font-black text-slate-900 tracking-tight">Technical Specifications</h3>
          <div className="bg-white rounded-3xl border border-slate-100 shadow-subtle overflow-hidden">
            <table className="w-full text-xs">
              <tbody className="divide-y divide-slate-100">
                {product.specifications.map((s, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/60">
                    <td className="p-3 font-semibold text-slate-500 w-1/2 bg-slate-50/50">{s.spec_key}</td>
                    <td className="p-3 font-bold text-slate-900 w-1/2">{s.spec_value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* Customer Reviews & Feedback Section */}
      <div className="pt-8 border-t border-slate-200 space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[11px] font-black uppercase tracking-wider text-brand-600 block">Patient & Athlete Feedback</span>
            <h3 className="text-xl font-black text-slate-900">Verified Buyer Reviews ({product.reviews.length})</h3>
          </div>
        </div>

        {/* Write a Review Form */}
        <form onSubmit={handleReviewSubmit} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-subtle space-y-4 text-xs">
          <h4 className="font-extrabold text-sm text-slate-900">Leave a Verified Customer Review</h4>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Your Star Rating</label>
              <select
                value={reviewRating}
                onChange={(e) => setReviewRating(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold"
              >
                <option value={5}>⭐⭐⭐⭐⭐ (5/5) - Outstanding Therapy</option>
                <option value={4}>⭐⭐⭐⭐ (4/5) - Very Good</option>
                <option value={3}>⭐⭐⭐ (3/5) - Average</option>
                <option value={2}>⭐⭐ (2/5) - Below Expectation</option>
                <option value={1}>⭐ (1/5) - Poor</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">Headline Summary</label>
              <input
                type="text"
                placeholder="e.g. Relieved my sciatica in 1 week!"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Detailed Review Comment</label>
            <textarea
              rows={3}
              required
              placeholder="Describe your recovery routine and performance with this equipment..."
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmittingReview}
            className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs disabled:opacity-40"
          >
            {isSubmittingReview ? 'Submitting Review...' : 'Post Customer Review'}
          </button>
        </form>

        {/* Existing Reviews List */}
        <div className="space-y-3">
          {product.reviews.map((r) => (
            <div key={r.id} className="p-5 rounded-2xl bg-white border border-slate-100 shadow-subtle space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-slate-900">{r.author_name}</span>
                  {r.is_verified_purchase && (
                    <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-emerald-100 text-emerald-800">
                      ✓ Verified Nigerian Buyer
                    </span>
                  )}
                </div>
                <RatingStars rating={r.rating} showCount={false} />
              </div>
              {r.title && <p className="font-bold text-slate-800">{r.title}</p>}
              <p className="text-slate-600 leading-relaxed">{r.comment}</p>
              <p className="text-[10px] text-slate-400 font-medium pt-1">
                Posted: {new Date(r.created_at).toLocaleDateString('en-GB')}
              </p>
            </div>
          ))}
        </div>

      </div>

    </div>
  );
};

