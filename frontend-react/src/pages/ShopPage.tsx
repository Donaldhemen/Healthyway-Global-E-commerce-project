import React, { useState, useEffect } from 'react';
import { catalogService } from '../services/catalogService';
import { ProductCard as ProductCardType, Category, Brand } from '../types';
import { ProductCard } from '../components/products/ProductCard';
import { CurrencyDisplay } from '../components/common/CurrencyDisplay';

interface ShopPageProps {
  onSelectProduct?: (product: ProductCardType) => void;
  onCompareToggle?: (productId: string) => void;
  comparedIds?: string[];
  initialCategory?: string;
  initialQuery?: string;
}

export const ShopPage: React.FC<ShopPageProps> = ({
  onSelectProduct,
  onCompareToggle,
  comparedIds = [],
  initialCategory = '',
  initialQuery = '',
}) => {
  const [products, setProducts] = useState<ProductCardType[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Filters state
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [selectedBrand, setSelectedBrand] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<number>(1000000);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [sortOption, setSortOption] = useState<'newest' | 'price_asc' | 'price_desc' | 'rating'>('newest');
  const [searchQuery, setSearchQuery] = useState<string>(initialQuery);

  useEffect(() => {
    Promise.all([catalogService.getCategories(), catalogService.getBrands()])
      .then(([cats, brs]) => {
        setCategories(cats);
        setBrands(brs);
      })
      .catch(() => {});
  }, []);

  const fetchFilteredProducts = () => {
    setIsLoading(true);
    catalogService
      .getProducts({
        q: searchQuery.trim() || undefined,
        category: selectedCategory || undefined,
        brand: selectedBrand || undefined,
        max_price: maxPrice < 1000000 ? maxPrice : undefined,
        sort: sortOption,
      })
      .then((data) => {
        let res = data;
        if (inStockOnly) {
          res = res.filter((p) => p.in_stock);
        }
        setProducts(res);
      })
      .catch(() => {
        setProducts([]);
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  useEffect(() => {
    fetchFilteredProducts();
  }, [selectedCategory, selectedBrand, maxPrice, inStockOnly, sortOption, searchQuery]);

  const handleResetFilters = () => {
    setSelectedCategory('');
    setSelectedBrand('');
    setMaxPrice(1000000);
    setInStockOnly(false);
    setSearchQuery('');
    setSortOption('newest');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Header Banner */}
      <div className="p-8 rounded-3xl bg-slate-900 text-white relative overflow-hidden shadow-premium">
        <div className="relative z-10 max-w-2xl space-y-2">
          <span className="text-[11px] font-black uppercase tracking-widest text-emerald-400">
            Official Nigerian Storefront
          </span>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight">Clinical Wellness Equipment Catalog</h1>
          <p className="text-xs sm:text-sm text-slate-300">
            Filter certified medical massage guns, heated neck wraps, commercial treadmills, and resistance gear.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
        
        {/* Filters Sidebar */}
        <div className="lg:col-span-1 bg-white p-6 rounded-3xl border border-slate-100 shadow-subtle space-y-6 text-xs sticky top-28">
          
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="font-black text-slate-900 uppercase tracking-wider text-[11px]">Filter Equipment</h3>
            <button
              onClick={handleResetFilters}
              className="text-[10px] font-bold text-brand-700 hover:text-brand-900"
            >
              Reset Filters
            </button>
          </div>

          {/* Search Query */}
          <div>
            <label className="block font-bold text-slate-700 mb-1.5">Keyword Search</label>
            <input
              type="text"
              placeholder="e.g. Percussion, 3.5 HP, Shiatsu..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-600"
            />
          </div>

          {/* Categories */}
          <div>
            <label className="block font-bold text-slate-700 mb-2">Department</label>
            <div className="space-y-1.5">
              <button
                onClick={() => setSelectedCategory('')}
                className={`w-full text-left px-3 py-2 rounded-xl font-bold transition-colors ${
                  selectedCategory === '' ? 'bg-brand-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                All Departments
              </button>
              {categories.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedCategory(c.slug)}
                  className={`w-full text-left px-3 py-2 rounded-xl font-bold transition-colors ${
                    selectedCategory === c.slug ? 'bg-brand-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          {/* Brand Filter */}
          <div>
            <label className="block font-bold text-slate-700 mb-1.5">Manufacturer Brand</label>
            <select
              value={selectedBrand}
              onChange={(e) => setSelectedBrand(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-brand-600"
            >
              <option value="">All Verified Brands</option>
              {brands.map((b) => (
                <option key={b.id} value={b.slug}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          {/* Price Range Slider */}
          <div>
            <div className="flex justify-between items-center mb-1.5 font-bold">
              <span className="text-slate-700">Max Budget:</span>
              <CurrencyDisplay amount={maxPrice} className="text-brand-900 font-black" />
            </div>
            <input
              type="range"
              min="20000"
              max="1000000"
              step="10000"
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-brand-800 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400 font-mono mt-1">
              <span>₦20,000</span>
              <span>₦1,000,000+</span>
            </div>
          </div>

          {/* In-Stock Toggle */}
          <div className="pt-2 border-t border-slate-100">
            <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="rounded text-brand-700 focus:ring-brand-600"
              />
              <span>In-Stock Only (Ready for Lagos Dispatch)</span>
            </label>
          </div>

        </div>

        {/* Product Grid Area */}
        <div className="lg:col-span-3 space-y-6">
          
          {/* Top Sort & Count Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-100 shadow-subtle text-xs">
            <span className="font-bold text-slate-600">
              Showing <strong className="text-slate-900">{products.length}</strong> recovery devices
            </span>

            <div className="flex items-center gap-2">
              <span className="text-slate-500 font-medium">Sort By:</span>
              <select
                value={sortOption}
                onChange={(e) => setSortOption(e.target.value as any)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-none"
              >
                <option value="newest">Newest Arrivals</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Highest Customer Rating</option>
              </select>
            </div>
          </div>

          {/* Grid */}
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="aspect-square bg-slate-100 rounded-3xl animate-pulse" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-100 p-16 text-center text-slate-500 space-y-3">
              <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-2xl">
                🔍
              </div>
              <h3 className="font-black text-slate-900 text-sm">No Matching Recovery Equipment</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                No items found matching your active filter criteria. Try expanding your price range or resetting filters.
              </p>
              <button
                onClick={handleResetFilters}
                className="mt-2 px-5 py-2.5 rounded-xl bg-brand-800 text-white font-bold text-xs"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  onSelect={onSelectProduct}
                  onCompareToggle={onCompareToggle}
                  isCompared={comparedIds.includes(p.id)}
                />
              ))}
            </div>
          )}

        </div>

      </div>

    </div>
  );
};

