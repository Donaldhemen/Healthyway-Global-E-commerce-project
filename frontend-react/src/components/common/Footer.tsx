import React, { useState } from 'react';
import { useToast } from '../../context/ToastContext';

export const Footer: React.FC = () => {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const { showToast } = useToast();

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail || !newsletterEmail.includes('@')) {
      showToast('Please enter a valid email address.', 'warning');
      return;
    }
    showToast('Thank you for subscribing! Check your inbox for your ₦5,000 wellness voucher.', 'success', 'Subscribed!');
    setNewsletterEmail('');
  };

  return (
    <footer className="bg-slate-950 text-slate-400 text-xs border-t border-slate-900 mt-20">
      
      {/* Newsletter & Value Proposition Strip */}
      <div className="border-b border-slate-900/80 bg-brand-950/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div>
              <span className="text-emerald-400 font-bold uppercase tracking-widest text-[11px]">Join Healthy Way Circle</span>
              <h3 className="text-2xl font-black text-white mt-1">Unlock ₦5,000 Off Your First Recovery Machine</h3>
              <p className="text-slate-400 text-xs mt-2 max-w-lg">
                Subscribe for clinical recovery protocols from Nigerian physiotherapists, VIP product drops, and exclusive flash discounts.
              </p>
            </div>
            <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-2 max-w-md lg:ml-auto w-full">
              <input
                type="email"
                placeholder="Enter your email (e.g. tunde@example.ng)"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                className="bg-slate-900/90 border border-slate-800 rounded-xl px-4 py-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 flex-1"
                required
              />
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shrink-0 transition-colors shadow-lg shadow-emerald-950/30"
              >
                Claim ₦5k Voucher
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Main Footer Links & Showroom Locations */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          
          {/* Brand Info */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white font-black text-lg">
                🌿
              </div>
              <div>
                <span className="block text-base font-black text-white tracking-tight">HEALTHY WAY GLOBAL</span>
                <span className="block text-[10px] font-bold tracking-widest text-emerald-400 uppercase">Recovery & Fitness Nigeria</span>
              </div>
            </div>
            <p className="text-slate-400 text-xs leading-relaxed max-w-sm">
              Nigeria's premier supplier of medical-grade percussion massage therapy, infrared heat shiatsu massagers, commercial treadmills, and home wellness infrastructure.
            </p>
            <div className="pt-2 flex items-center gap-3">
              <a
                href="https://wa.me/2348039990001"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-900/40 text-emerald-300 hover:bg-emerald-900/60 border border-emerald-800/40 transition-colors"
              >
                <span>💬</span> WhatsApp Showroom Line
              </a>
            </div>
          </div>

          {/* Showroom Centers */}
          <div>
            <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-4">Walk-in Showrooms</h4>
            <ul className="space-y-3">
              <li>
                <strong className="text-slate-300 block">Lagos Flagship & Service:</strong>
                <span>Plot 14 Admiralty Way, Lekki Phase 1, Lagos</span>
              </li>
              <li>
                <strong className="text-slate-300 block">Ikeja Fulfillment Hub:</strong>
                <span>8 Medical Center Road, Ikeja Central, Lagos</span>
              </li>
              <li>
                <strong className="text-slate-300 block">Abuja Experience Center:</strong>
                <span>Grand Square Mall, Wuse 2, Abuja FCT</span>
              </li>
            </ul>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-4">Shop Categories</h4>
            <ul className="space-y-2">
              <li><a href="/category/massage-equipment" className="hover:text-emerald-400 transition-colors">Massage Guns & Wraps</a></li>
              <li><a href="/category/cardio-fitness" className="hover:text-emerald-400 transition-colors">Motorized Treadmills</a></li>
              <li><a href="/category/strength-weights" className="hover:text-emerald-400 transition-colors">Cast Iron Hex Dumbbells</a></li>
              <li><a href="/category/yoga-recovery" className="hover:text-emerald-400 transition-colors">Orthopedic Yoga Mats</a></li>
              <li><a href="/shop" className="hover:text-emerald-400 transition-colors">All Wellness Gear</a></li>
            </ul>
          </div>

          {/* Trust & Support */}
          <div>
            <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-4">Customer Care</h4>
            <ul className="space-y-2">
              <li><a href="/track" className="hover:text-emerald-400 transition-colors">Track Consignment</a></li>
              <li><a href="/about" className="hover:text-emerald-400 transition-colors">About Healthy Way</a></li>
              <li><a href="/contact" className="hover:text-emerald-400 transition-colors">Contact & Repairs</a></li>
              <li><span className="text-slate-500">7-Day RMA Policy</span></li>
              <li><span className="text-slate-500">12-Month Nigerian Warranty</span></li>
            </ul>
          </div>

        </div>

        {/* Bottom Bar & Trust Badges */}
        <div className="border-t border-slate-900 mt-12 pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-[11px]">
          <p>© {new Date().getFullYear()} Healthy Way Global Limited (RC 1849201). All Rights Reserved.</p>
          <div className="flex items-center gap-3 text-slate-400">
            <span>Official Couriers: GIG Logistics • Kwik Express</span>
            <span>|</span>
            <span>Secured by Paystack (PCI-DSS Level 1)</span>
          </div>
        </div>

      </div>
    </footer>
  );
};

