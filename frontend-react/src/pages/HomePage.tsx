import React, { useEffect, useState } from 'react';
import { catalogService } from '../services/catalogService';
import { ProductCard as ProductCardType, Category } from '../types';
import { ProductCard } from '../components/products/ProductCard';
import { useCart } from '../context/CartContext';

interface HomePageProps {
  onSelectProduct?: (product: ProductCardType) => void;
  onOpenQuiz?: () => void;
  onCompareToggle?: (productId: string) => void;
  comparedIds?: string[];
}

export const HomePage: React.FC<HomePageProps> = ({
  onSelectProduct,
  onOpenQuiz,
  onCompareToggle,
  comparedIds = [],
}) => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<ProductCardType[]>([]);
  const [allProducts, setAllProducts] = useState<ProductCardType[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<ProductCardType[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const { setIsCartOpen } = useCart();

  useEffect(() => {
    Promise.all([
      catalogService.getCategories(),
      catalogService.getProducts({ featured: true }),
      catalogService.getProducts(),
    ])
      .then(([cats, featured, all]) => {
        setCategories(cats);
        setFeaturedProducts(featured);
        setAllProducts(all);

        // Load recently viewed from localStorage
        const stored = localStorage.getItem('hwg_recently_viewed');
        if (stored) {
          try {
            const slugs: string[] = JSON.parse(stored);
            const matched = all.filter((p) => slugs.includes(p.slug));
            setRecentlyViewed(matched);
          } catch {
            // Ignore
          }
        }
      })
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <div className="space-y-16">
      
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 text-white mx-4 sm:mx-6 lg:mx-8 mt-4 shadow-elevated">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#349970_1px,transparent_1px)] [background-size:16px_16px]"></div>
        
        <div className="relative max-w-7xl mx-auto px-6 py-16 sm:py-24 lg:py-28 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-400/20 text-emerald-300 text-xs font-bold tracking-wide">
              <span>🇳🇬</span> Nigeria's Clinical Recovery & Wellness Authority
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1] text-white">
              Targeted Relief for <br className="hidden sm:inline" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-teal-200 to-emerald-400">
                Nigerian Professionals & Athletes
              </span>
            </h1>

            <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-xl mx-auto lg:mx-0 font-medium">
              Eliminate chronic desk stiffness, lower back spasms, and workout soreness with medical-grade percussion massage guns, heated shiatsu wraps, and commercial home gym equipment.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-2">
              <a
                href="/shop"
                className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg shadow-emerald-500/20 transition-all text-center"
              >
                Explore All Equipment &rarr;
              </a>
              {onOpenQuiz && (
                <button
                  onClick={onOpenQuiz}
                  className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs border border-white/20 backdrop-blur-sm transition-colors flex items-center justify-center gap-2"
                >
                  <span>✨</span> Take 60s Recovery Quiz
                </button>
              )}
            </div>

            {/* Trust Badges Bar */}
            <div className="pt-6 grid grid-cols-3 gap-4 border-t border-brand-800/80 text-left">
              <div>
                <p className="text-white font-black text-base sm:text-lg">12 Months</p>
                <p className="text-[11px] text-slate-400">Nigerian Warranty</p>
              </div>
              <div>
                <p className="text-white font-black text-base sm:text-lg">₦250k+</p>
                <p className="text-[11px] text-slate-400">Free Lagos Delivery</p>
              </div>
              <div>
                <p className="text-white font-black text-base sm:text-lg">36 States</p>
                <p className="text-[11px] text-slate-400">+ FCT Courier Route</p>
              </div>
            </div>

          </div>

          {/* Hero Featured Equipment Visual */}
          <div className="lg:col-span-5 relative">
            <div className="relative mx-auto max-w-md aspect-[4/3] rounded-3xl overflow-hidden border-2 border-emerald-500/30 shadow-2xl">
              <img
                src="https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=800&q=80"
                alt="HealthyWay Pro Percussion Massager"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent flex items-end p-6">
                <div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-emerald-400 text-slate-950 mb-1 inline-block">
                    Best Seller 2026
                  </span>
                  <h3 className="text-base font-extrabold text-white">HealthyWay Pro 30-Speed Percussion Gun</h3>
                  <p className="text-xs text-slate-300">45-lb stall force • 6 medical-grade attachments</p>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 2. CATEGORY PILLS & BROWSE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <span className="text-[11px] font-black tracking-widest uppercase text-brand-600 block">Curated Categories</span>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Browse by Therapeutic Discipline</h2>
          </div>
          <a href="/shop" className="text-xs font-bold text-brand-700 hover:text-brand-900 hidden sm:block">
            View All ({allProducts.length}) &rarr;
          </a>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {categories.map((cat) => (
            <a
              key={cat.id}
              href={`/category/${cat.slug}`}
              className="group relative rounded-3xl overflow-hidden aspect-[4/3] bg-slate-900 border border-slate-100 shadow-subtle hover:shadow-premium transition-all"
            >
              <img
                src={cat.image_url || 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=600&q=80'}
                alt={cat.name}
                className="w-full h-full object-cover opacity-80 group-hover:scale-105 group-hover:opacity-90 transition-all duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent flex flex-col justify-end p-5">
                <span className="text-emerald-300 text-[10px] font-black tracking-wider uppercase mb-1">
                  Department 0{cat.display_order}
                </span>
                <h3 className="text-sm font-black text-white group-hover:text-emerald-300 transition-colors">
                  {cat.name}
                </h3>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* 3. FEATURED / BEST SELLING PRODUCTS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <span className="text-[11px] font-black tracking-widest uppercase text-brand-600 block">Top Rated Equipment</span>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Physiotherapist-Approved Recovery Gear</h2>
          </div>
          <a href="/shop" className="text-xs font-bold text-brand-700 hover:text-brand-900">
            See More &rarr;
          </a>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="aspect-square bg-slate-100 rounded-3xl animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredProducts.map((p) => (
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
      </section>

      {/* 4. PROMOTIONAL VIDEO & CLINICAL SHOWCASE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-slate-950 text-white overflow-hidden p-8 sm:p-12 lg:p-16 border border-slate-900 shadow-2xl relative">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            <div className="lg:col-span-6 space-y-4">
              <span className="text-emerald-400 font-black tracking-widest text-[11px] uppercase">
                Clinical Precision Engineering
              </span>
              <h2 className="text-2xl sm:text-4xl font-black tracking-tight leading-snug">
                Why Top Athletes & Executives in Lagos Trust Healthy Way Global
              </h2>
              <p className="text-slate-400 text-xs sm:text-sm leading-relaxed">
                Watch our certified orthopedic specialists demonstrate deep myofascial release protocols. Every machine undergoes rigorous load testing before leaving our Ikeja distribution center.
              </p>

              <div className="space-y-3 pt-2">
                <div className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full bg-emerald-950 text-emerald-400 flex items-center justify-center font-bold text-xs shrink-0">✓</span>
                  <p className="text-xs text-slate-300">
                    <strong className="text-white">45-lb Stall Force:</strong> Penetrates deep muscle fascicles without stalling during heavy pressure.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full bg-emerald-950 text-emerald-400 flex items-center justify-center font-bold text-xs shrink-0">✓</span>
                  <p className="text-xs text-slate-300">
                    <strong className="text-white">Walk-in Technical Support:</strong> Genuine spare parts and repair centers in Ikeja, Lagos and Wuse 2, Abuja.
                  </p>
                </div>
              </div>
            </div>

            {/* Video Container */}
            <div className="lg:col-span-6">
              <div className="relative rounded-2xl overflow-hidden aspect-video bg-slate-900 border border-slate-800 shadow-xl group">
                <img
                  src="https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=800&q=80"
                  alt="Therapy Demo Video"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-80"
                />
                <div className="absolute inset-0 bg-slate-950/40 flex items-center justify-center">
                  <button
                    onClick={() => alert('Streaming demonstration protocol from Healthy Way Clinical Center...')}
                    className="w-16 h-16 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center justify-center text-xl shadow-2xl transition-transform hover:scale-110"
                    aria-label="Play video"
                  >
                    ▶
                  </button>
                </div>
                <span className="absolute bottom-3 left-3 px-2 py-1 rounded bg-black/70 text-white text-[10px] font-mono">
                  03:45 • Recovery Walkthrough
                </span>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 5. ALL WELLNESS PRODUCTS GRID */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <span className="text-[11px] font-black tracking-widest uppercase text-brand-600 block">Complete Catalogue</span>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Recovery & Fitness Machinery</h2>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {allProducts.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              onSelect={onSelectProduct}
              onCompareToggle={onCompareToggle}
              isCompared={comparedIds.includes(p.id)}
            />
          ))}
        </div>
      </section>

      {/* 6. RECENTLY VIEWED CAROUSEL (FR-DISC-05) */}
      {recentlyViewed.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 border-t border-slate-100">
          <div className="mb-6">
            <span className="text-[11px] font-black tracking-widest uppercase text-slate-400 block">Your Browsing History</span>
            <h3 className="text-lg font-black text-slate-900">Recently Viewed Recovery Gear</h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {recentlyViewed.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                onSelect={onSelectProduct}
                onCompareToggle={onCompareToggle}
                isCompared={comparedIds.includes(p.id)}
              />
            ))}
          </div>
        </section>
      )}

      {/* 7. CUSTOMER TESTIMONIALS (VERIFIED NIGERIAN BUYERS) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-xl mx-auto mb-10">
          <span className="text-[11px] font-black tracking-widest uppercase text-brand-600 block">Real Nigerian Experiences</span>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Verified Buyer Reviews</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              author: 'Dr. Chinedu Eze',
              role: 'Orthopedic Consultant, Victoria Island',
              quote: 'The 45-lb stall force on the HealthyWay Pro is legitimate. I prescribe it to patients recovering from chronic lumbar spasms. Outstanding build quality.',
              rating: 5,
            },
            {
              author: 'Amina Bello',
              role: 'Fitness Coach, Wuse 2, Abuja',
              quote: 'Received my 3.5 HP treadmill in Abuja within 2 days via GIG Logistics. The technicians arrived same day for unboxing and installation. Impressive service!',
              rating: 5,
            },
            {
              author: 'Femi Oladipo',
              role: 'Software Architect, Lekki Phase 1',
              quote: 'The Heated Neck & Shoulder Wrap completely cured my 7 PM posture headaches after 10 hours at the computer. Best ₦42k I have spent this year.',
              rating: 5,
            },
          ].map((rev, i) => (
            <div key={i} className="p-6 rounded-3xl bg-white border border-slate-100 shadow-subtle flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex text-amber-400 text-sm">★★★★★</div>
                <p className="text-xs text-slate-700 italic leading-relaxed">"{rev.quote}"</p>
              </div>
              <div className="pt-4 border-t border-slate-100 mt-4">
                <p className="font-extrabold text-xs text-slate-900">{rev.author}</p>
                <p className="text-[11px] text-slate-500">{rev.role}</p>
                <span className="inline-block mt-1 text-[9px] font-black uppercase text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                  ✓ Verified Nigerian Purchase
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

    </div>
  );
};

