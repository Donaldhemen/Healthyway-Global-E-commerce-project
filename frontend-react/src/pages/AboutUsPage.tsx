import React from 'react';

export const AboutUsPage: React.FC = () => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
      
      {/* Hero */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <span className="text-xs font-black uppercase tracking-widest text-brand-600">
          Our Clinical Purpose
        </span>
        <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight">
          Empowering Nigerian Bodies to Heal, Rebuild & Thrive
        </h1>
        <p className="text-slate-600 text-sm sm:text-base leading-relaxed font-medium">
          Healthy Way Global was established to bridge the gap between high-end international physical therapy technology and the everyday wellness needs of Nigerians living with postural stress, traffic fatigue, and athletic strain.
        </p>
      </div>

      {/* 3 Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="p-8 rounded-3xl bg-white border border-slate-100 shadow-subtle space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-black text-xl">
            🩺
          </div>
          <h3 className="font-extrabold text-base text-slate-900">Clinical Grade Standards</h3>
          <p className="text-xs text-slate-600 leading-relaxed font-medium">
            We reject fragile plastic gadgets. Every massage gun features minimum 40-lb stall force brushless motors, medical silicone heads, and tested battery longevity suited for Nigerian power realities.
          </p>
        </div>

        <div className="p-8 rounded-3xl bg-white border border-slate-100 shadow-subtle space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-brand-100 text-brand-800 flex items-center justify-center font-black text-xl">
            🛡️
          </div>
          <h3 className="font-extrabold text-base text-slate-900">1-Year Nigerian Warranty</h3>
          <p className="text-xs text-slate-600 leading-relaxed font-medium">
            No shipping overseas for repairs. We operate dedicated technical walk-in service centers in Ikeja, Lagos and Wuse 2, Abuja stocked with original components.
          </p>
        </div>

        <div className="p-8 rounded-3xl bg-white border border-slate-100 shadow-subtle space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-cyan-100 text-cyan-800 flex items-center justify-center font-black text-xl">
            🚚
          </div>
          <h3 className="font-extrabold text-base text-slate-900">Nationwide GIG Logistics</h3>
          <p className="text-xs text-slate-600 leading-relaxed font-medium">
            Partnered with GIG Logistics and Kwik Express for automated tracking, express transit, and complimentary white-glove assembly for treadmills in Lagos and Abuja.
          </p>
        </div>
      </div>

      {/* Showroom & Distribution Center Info */}
      <div className="rounded-3xl bg-slate-950 text-white p-8 sm:p-12 lg:p-16 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
        <div className="space-y-4">
          <span className="text-emerald-400 font-bold uppercase tracking-widest text-xs">Physical Presence</span>
          <h2 className="text-2xl sm:text-3xl font-black">Experience Centers in Lagos & Abuja</h2>
          <p className="text-slate-400 text-xs sm:text-sm leading-relaxed">
            Test all machines before purchase. Our certified physiotherapy consultants guide you on proper massage gun stroke depth, ergonomic neck wraps, and treadmill shock absorption settings.
          </p>
          <ul className="space-y-2 text-xs text-slate-300 pt-2">
            <li>📍 <strong>Lagos:</strong> Plot 14 Admiralty Way, Lekki Phase 1</li>
            <li>📍 <strong>Distribution Hub:</strong> Ikeja Central Logistics Facility, Lagos</li>
            <li>📍 <strong>Abuja:</strong> Grand Square Mall, Wuse 2, Abuja FCT</li>
          </ul>
        </div>

        <div className="rounded-2xl overflow-hidden aspect-[4/3] bg-slate-900 border border-slate-800 shadow-2xl">
          <img
            src="https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=800&q=80"
            alt="Healthy Way Global Center"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

    </div>
  );
};

