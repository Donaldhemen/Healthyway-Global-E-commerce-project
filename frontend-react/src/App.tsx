import React, { useState } from 'react';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';

import { AnnouncementBar } from './components/common/AnnouncementBar';
import { Navbar } from './components/common/Navbar';
import { Footer } from './components/common/Footer';

import { HomePage } from './pages/HomePage';
import { ShopPage } from './pages/ShopPage';
import { ProductDetailsPage } from './pages/ProductDetailsPage';
import { CustomerAccountPage } from './pages/CustomerAccountPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AboutUsPage } from './pages/AboutUsPage';
import { ContactPage } from './pages/ContactPage';

import { ProductComparisonModal } from './components/products/ProductComparisonModal';
import { WellnessQuizModal } from './components/products/WellnessQuizModal';
import { CartDrawer } from './components/cart/CartDrawer';
import { CheckoutModal } from './components/checkout/CheckoutModal';
import { PaystackModal } from './components/checkout/PaystackModal';
import { OrderReceiptModal } from './components/order/OrderReceiptModal';
import { TrackingModal } from './components/order/TrackingModal';
import { InvoiceModal } from './components/order/InvoiceModal';
import { AuthModal } from './components/auth/AuthModal';

import { ProductCard as ProductCardType, PaymentInitResponse, PaymentVerifyResponse } from './types';

export const AppContent: React.FC = () => {
  // Client route based on window.location.pathname
  const path = window.location.pathname;
  const searchParams = new URLSearchParams(window.location.search);
  const queryParam = searchParams.get('q') || '';

  // Extract slug if on PDP or Category page
  const productSlug = path.startsWith('/products/') ? path.replace('/products/', '') : '';
  const categorySlug = path.startsWith('/category/') ? path.replace('/category/', '') : '';

  // Modals state
  const [selectedProductSlug, setSelectedProductSlug] = useState<string>(productSlug);
  const [comparedProductIds, setComparedProductIds] = useState<string[]>([]);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [isQuizOpen, setIsQuizOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isTrackingOpen, setIsTrackingOpen] = useState(false);
  const [trackingReference, setTrackingReference] = useState('');
  const [viewingInvoiceOrderNum, setViewingInvoiceOrderNum] = useState<string | null>(null);

  // Paystack & Order Receipt
  const [paystackData, setPaystackData] = useState<PaymentInitResponse | null>(null);
  const [receiptData, setReceiptData] = useState<PaymentVerifyResponse | null>(null);

  // Active view override
  const [activeView, setActiveView] = useState<'home' | 'shop' | 'pdp' | 'account' | 'admin' | 'about' | 'contact'>(
    path === '/account'
      ? 'account'
      : path === '/admin'
      ? 'admin'
      : path === '/about'
      ? 'about'
      : path === '/contact'
      ? 'contact'
      : path === '/shop' || categorySlug || queryParam
      ? 'shop'
      : productSlug
      ? 'pdp'
      : 'home'
  );

  const handleSelectProduct = (p: ProductCardType) => {
    setSelectedProductSlug(p.slug);
    setActiveView('pdp');
    window.history.pushState({}, '', `/products/${p.slug}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCompareToggle = (id: string) => {
    setComparedProductIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((i) => i !== id);
      }
      if (prev.length >= 3) {
        alert('You can compare a maximum of 3 products simultaneously.');
        return prev;
      }
      return [...prev, id];
    });
    setIsCompareOpen(true);
  };

  const handleRemoveCompareId = (id: string) => {
    setComparedProductIds((prev) => prev.filter((i) => i !== id));
  };

  const handlePaymentInitiated = (initData: PaymentInitResponse) => {
    setPaystackData(initData);
  };

  const handlePaymentSuccess = (verRes: PaymentVerifyResponse) => {
    setPaystackData(null);
    setReceiptData(verRes);
  };

  const handleTrackConsignment = (ref: string) => {
    setTrackingReference(ref);
    setIsTrackingOpen(true);
  };

  const handleViewInvoice = (orderNum: string) => {
    setViewingInvoiceOrderNum(orderNum);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAF9]">
      <AnnouncementBar />
      <Navbar
        onOpenQuiz={() => setIsQuizOpen(true)}
        onOpenTracking={() => {
          setTrackingReference('');
          setIsTrackingOpen(true);
        }}
        onOpenAdmin={() => {
          setActiveView('admin');
          window.history.pushState({}, '', '/admin');
        }}
        onOpenCustomerAccount={() => {
          setActiveView('account');
          window.history.pushState({}, '', '/account');
        }}
      />

      {/* Main Page View Switcher */}
      <main className="flex-1">
        {activeView === 'home' && (
          <HomePage
            onSelectProduct={handleSelectProduct}
            onOpenQuiz={() => setIsQuizOpen(true)}
            onCompareToggle={handleCompareToggle}
            comparedIds={comparedProductIds}
          />
        )}

        {activeView === 'shop' && (
          <ShopPage
            onSelectProduct={handleSelectProduct}
            onCompareToggle={handleCompareToggle}
            comparedIds={comparedProductIds}
            initialCategory={categorySlug}
            initialQuery={queryParam}
          />
        )}

        {activeView === 'pdp' && (
          <ProductDetailsPage
            slug={selectedProductSlug || productSlug}
            onBackToShop={() => {
              setActiveView('shop');
              window.history.pushState({}, '', '/shop');
            }}
            onCompareToggle={handleCompareToggle}
            isCompared={comparedProductIds.includes(selectedProductSlug)}
          />
        )}

        {activeView === 'account' && (
          <CustomerAccountPage
            onViewInvoice={handleViewInvoice}
            onTrackOrder={handleTrackConsignment}
          />
        )}

        {activeView === 'admin' && <AdminDashboardPage />}
        {activeView === 'about' && <AboutUsPage />}
        {activeView === 'contact' && <ContactPage />}
      </main>

      <Footer />

      {/* Persistent Global Modals */}
      <CartDrawer onProceedToCheckout={() => setIsCheckoutOpen(true)} />
      
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        onPaymentInitiated={handlePaymentInitiated}
      />

      <PaystackModal
        isOpen={!!paystackData}
        onClose={() => setPaystackData(null)}
        orderNumber={paystackData?.order_number || ''}
        paymentReference={paystackData?.payment_reference || ''}
        amountNgn={paystackData?.amount_ngn || 0}
        onPaymentSuccess={handlePaymentSuccess}
      />

      <OrderReceiptModal
        isOpen={!!receiptData}
        onClose={() => setReceiptData(null)}
        receiptData={receiptData}
        onTrackOrder={handleTrackConsignment}
        onViewInvoice={handleViewInvoice}
      />

      <TrackingModal
        isOpen={isTrackingOpen}
        onClose={() => setIsTrackingOpen(false)}
        initialReference={trackingReference}
      />

      <InvoiceModal
        isOpen={!!viewingInvoiceOrderNum}
        onClose={() => setViewingInvoiceOrderNum(null)}
        orderNumber={viewingInvoiceOrderNum || ''}
      />

      <ProductComparisonModal
        isOpen={isCompareOpen}
        onClose={() => setIsCompareOpen(false)}
        productIds={comparedProductIds}
        onRemoveId={handleRemoveCompareId}
      />

      <WellnessQuizModal
        isOpen={isQuizOpen}
        onClose={() => setIsQuizOpen(false)}
        onSelectProduct={handleSelectProduct}
      />

      <AuthModal />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <ToastProvider>
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
            <AppContent />
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </ToastProvider>
  );
};

export default App;

