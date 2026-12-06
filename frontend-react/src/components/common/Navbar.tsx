import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';

interface NavbarProps {
  onOpenQuiz?: () => void;
  onOpenTracking?: () => void;
  onOpenAdmin?: () => void;
  onOpenCustomerAccount?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenQuiz,
  onOpenTracking,
  onOpenAdmin,
  onOpenCustomerAccount,
}) => {
  const { user, isAuthenticated, isAdmin, isStaff, logout, openAuthModal } = useAuth();
  const { totalItems, setIsCartOpen } = useCart();
  const { totalSaved, setIsWishlistOpen } = useWishlist();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      window.location.href = `/search?q=${encodeURIComponent(searchQuery.trim())}`;
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-100 shadow-subtle">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20 gap-4">
          
          {/* Brand Logo */}
          <a href="/" className="flex items-center gap-3 shrink-0 group">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-brand-900 via-brand-800 to-brand-600 flex items-center justify-center text-white shadow-md shadow-brand-900/20 group-hover:scale-105 transition-transform">
              <svg className="w-6 h-6 text-emerald-300" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
              </svg>
            </div>
            <div>
              <span className="block text-lg font-black text-slate-900 tracking-tight leading-none group-hover:text-brand-800 transition-colors">
                HEALTHY WAY
              </span>
              <span className="block text-[10px] font-bold tracking-widest text-brand-600 uppercase mt-0.5">
                GLOBAL NIGERIA
              </span>
            </div>
          </a>

          {/* Desktop Search Bar */}
          <form onSubmit={handleSearchSubmit} className="hidden lg:flex flex-1 max-w-md mx-4">
            <div className="relative w-full">
              <input
                type="text"
                placeholder="Search massage guns, treadmills, reflexology..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-full py-2.5 pl-11 pr-4 text-xs font-medium text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600 transition-all shadow-inner"
              />
              <svg
                className="w-4 h-4 text-slate-400 absolute left-4 top-3"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </form>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-bold text-slate-600">
            <a href="/shop" className="hover:text-brand-700 transition-colors">
              Shop All
            </a>
            <a href="/category/massage-equipment" className="hover:text-brand-700 transition-colors">
              Massage & Recovery
            </a>
            <a href="/category/cardio-fitness" className="hover:text-brand-700 transition-colors">
              Cardio
            </a>
            {onOpenQuiz && (
              <button
                onClick={onOpenQuiz}
                className="text-brand-700 bg-brand-50 hover:bg-brand-100 px-3 py-1.5 rounded-full transition-colors flex items-center gap-1.5"
              >
                <span>✨</span> 60s Quiz
              </button>
            )}
            {onOpenTracking && (
              <button
                onClick={onOpenTracking}
                className="hover:text-brand-700 transition-colors"
              >
                Track Order
              </button>
            )}
          </nav>

          {/* User Actions */}
          <div className="flex items-center gap-3">
            
            {/* Wishlist Icon */}
            <button
              onClick={() => setIsWishlistOpen(true)}
              className="relative p-2.5 rounded-full text-slate-600 hover:text-brand-700 hover:bg-brand-50 transition-colors"
              aria-label="Wishlist"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
              {totalSaved > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center">
                  {totalSaved}
                </span>
              )}
            </button>

            {/* Shopping Cart Drawer Trigger */}
            <button
              onClick={() => setIsCartOpen(true)}
              className="relative p-2.5 rounded-full text-slate-600 hover:text-brand-700 hover:bg-brand-50 transition-colors"
              aria-label="Shopping Cart"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
              {totalItems > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-brand-600 text-white text-[10px] font-black flex items-center justify-center animate-pulse">
                  {totalItems}
                </span>
              )}
            </button>

            {/* Account Menu */}
            <div className="relative">
              {isAuthenticated ? (
                <div>
                  <button
                    onClick={() => setAccountMenuOpen(!accountMenuOpen)}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors"
                  >
                    <div className="w-6 h-6 rounded-full bg-brand-700 text-white flex items-center justify-center text-[11px] font-black">
                      {user?.first_name?.charAt(0) || 'U'}
                    </div>
                    <span className="hidden sm:inline max-w-[80px] truncate">{user?.first_name}</span>
                    <svg className="w-3.5 h-3.5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {/* Dropdown Menu */}
                  {accountMenuOpen && (
                    <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-elevated border border-slate-100 py-2 z-50 text-xs">
                      <div className="px-4 py-2 border-b border-slate-100">
                        <p className="font-bold text-slate-900">{user?.first_name} {user?.last_name}</p>
                        <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                        <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-black bg-brand-100 text-brand-800">
                          {user?.role}
                        </span>
                      </div>
                      
                      {onOpenCustomerAccount && (
                        <button
                          onClick={() => {
                            setAccountMenuOpen(false);
                            onOpenCustomerAccount();
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-slate-50 text-slate-700 font-semibold"
                        >
                          My Orders & Addresses
                        </button>
                      )}

                      {(isAdmin || isStaff) && onOpenAdmin && (
                        <button
                          onClick={() => {
                            setAccountMenuOpen(false);
                            onOpenAdmin();
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-brand-50 text-brand-700 font-bold flex items-center justify-between"
                        >
                          <span>Back-Office Admin</span>
                          <span className="text-[10px] bg-brand-200 text-brand-900 px-1.5 py-0.5 rounded font-black">STAFF</span>
                        </button>
                      )}

                      <button
                        onClick={() => {
                          setAccountMenuOpen(false);
                          logout();
                        }}
                        className="w-full text-left px-4 py-2 text-rose-600 hover:bg-rose-50 font-semibold border-t border-slate-100 mt-1"
                      >
                        Sign Out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  onClick={() => openAuthModal('login')}
                  className="px-4 py-2 rounded-full bg-brand-800 hover:bg-brand-900 text-white text-xs font-bold shadow-md shadow-brand-900/10 transition-all hover:shadow-brand-900/20"
                >
                  Sign In
                </button>
              )}
            </div>

            {/* Mobile Menu Hamburger */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-slate-600 hover:text-slate-900"
              aria-label="Toggle mobile menu"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={mobileMenuOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} />
              </svg>
            </button>

          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-100 py-4 px-2 space-y-3">
            <form onSubmit={handleSearchSubmit} className="mb-3">
              <input
                type="text"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-100 border-none rounded-xl py-2 px-3 text-xs"
              />
            </form>
            <a href="/shop" className="block px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 rounded-lg">
              Shop All Equipment
            </a>
            <a href="/category/massage-equipment" className="block px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 rounded-lg">
              Massage & Recovery
            </a>
            <a href="/category/cardio-fitness" className="block px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 rounded-lg">
              Cardio Machines
            </a>
            {onOpenQuiz && (
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenQuiz();
                }}
                className="w-full text-left px-3 py-2 text-xs font-bold text-brand-700 bg-brand-50 rounded-lg"
              >
                ✨ 60-Second Wellness Quiz
              </button>
            )}
            {onOpenTracking && (
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenTracking();
                }}
                className="w-full text-left px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 rounded-lg"
              >
                🚚 Track Consignment
              </button>
            )}
          </div>
        )}

      </div>
    </header>
  );
};

