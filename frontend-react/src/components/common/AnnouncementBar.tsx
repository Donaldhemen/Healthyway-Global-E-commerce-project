import React from 'react';

export const AnnouncementBar: React.FC = () => {
  return (
    <aside aria-label="Announcement" className="bg-brand-900 text-brand-100 text-[11px] font-semibold py-2 px-4 border-b border-brand-800 tracking-wide">
      <div className="max-w-7xl mx-auto flex items-center justify-between flex-wrap gap-2 text-center md:text-left">
        <div className="flex items-center gap-2 mx-auto md:mx-0">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span>Complimentary Delivery in Lagos on orders over ₦250,000</span>
          <span className="hidden sm:inline text-brand-400">|</span>
          <span className="hidden sm:inline">Use code <strong className="text-white underline decoration-emerald-400">RECOVERY10</strong> for 10% off</span>
        </div>
        <div className="hidden md:flex items-center gap-5 text-[11px] opacity-90 mx-auto md:mx-0">
          <span className="flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
            1-Year Local Nigerian Warranty
          </span>
          <span className="flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            </svg>
            Showrooms: Ikeja (Lagos) & Wuse 2 (Abuja)
          </span>
        </div>
      </div>
    </aside>
  );
};

