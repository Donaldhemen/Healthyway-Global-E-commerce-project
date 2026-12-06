import React, { useState } from 'react';
import { useToast } from '../context/ToastContext';

export const ContactPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('Product Recommendation & Sizing');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { showToast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setTimeout(() => {
      showToast('Thank you! Your message has been routed to our Lagos client care desk.', 'success', 'Message Received');
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
      setIsSubmitting(false);
    }, 600);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <span className="text-xs font-black uppercase tracking-widest text-brand-600">Client Support & Repairs</span>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">Contact Healthy Way Global</h1>
        <p className="text-xs sm:text-sm text-slate-500 font-medium">
          Speak with our physical therapy equipment consultants or request technician service in Lagos & Abuja.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        
        {/* Contact Info & Channels */}
        <div className="lg:col-span-5 space-y-6 text-xs">
          <div className="p-6 rounded-3xl bg-white border border-slate-100 shadow-subtle space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider">Direct Channels</h3>
            
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <span className="text-xl">📞</span>
                <div>
                  <strong className="text-slate-900 block font-bold">Client Support Line:</strong>
                  <span className="text-slate-600 font-mono">+234 803 999 0001 / +234 800 HEALTHY</span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="text-xl">💬</span>
                <div>
                  <strong className="text-slate-900 block font-bold">Showroom WhatsApp:</strong>
                  <a href="https://wa.me/2348039990001" target="_blank" rel="noreferrer" className="text-emerald-700 font-bold underline">
                    Chat with Lekki Showroom Desk
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="text-xl">✉️</span>
                <div>
                  <strong className="text-slate-900 block font-bold">Email Inquiries:</strong>
                  <span className="text-slate-600">support@healthywayglobal.ng</span>
                </div>
              </div>
            </div>
          </div>

          {/* Showroom Addresses */}
          <div className="p-6 rounded-3xl bg-slate-900 text-white space-y-4 shadow-premium">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-emerald-400">Walk-in Showroom Hours</h3>
            <div className="space-y-3 text-slate-300">
              <div>
                <strong className="text-white block font-bold">Lekki Flagship Center:</strong>
                <span>Plot 14 Admiralty Way, Lekki Phase 1, Lagos</span>
                <p className="text-[11px] text-slate-400">Monday - Saturday: 8:00 AM - 7:00 PM</p>
              </div>
              <div className="pt-2 border-t border-slate-800">
                <strong className="text-white block font-bold">Abuja Experience Center:</strong>
                <span>Grand Square Mall, Wuse 2, Abuja FCT</span>
                <p className="text-[11px] text-slate-400">Monday - Saturday: 9:00 AM - 6:00 PM</p>
              </div>
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="lg:col-span-7">
          <form onSubmit={handleSubmit} className="p-8 rounded-3xl bg-white border border-slate-100 shadow-subtle space-y-4 text-xs">
            <h3 className="text-base font-extrabold text-slate-900">Send an Inquiry or Technician Request</h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Your Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dr. Ngozi Eze"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-600"
                />
              </div>
              <div>
                <label className="block text-slate-700 font-bold mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="ngozi@example.ng"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Nigerian Phone Number *</label>
                <input
                  type="tel"
                  required
                  placeholder="08031234567"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-600"
                />
              </div>
              <div>
                <label className="block text-slate-700 font-bold mb-1">Reason for Inquiry</label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-brand-600"
                >
                  <option value="Product Recommendation & Sizing">Product Recommendation & Sizing</option>
                  <option value="Technician Installation Booking">Heavy Gear Installation Booking (Lagos/Abuja)</option>
                  <option value="Warranty Repair Claim">12-Month Local Warranty Claim</option>
                  <option value="Corporate / Clinic Bulk Order">Corporate Wellness / Clinic Bulk Supply</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Your Message or Physical Tension Details *</label>
              <textarea
                rows={4}
                required
                placeholder="Tell us about your physical condition or equipment requirements..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-600"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-8 py-3 rounded-2xl bg-brand-800 hover:bg-brand-900 text-white font-bold text-xs shadow-md transition-colors disabled:opacity-40"
            >
              {isSubmitting ? 'Sending Message...' : 'Dispatch Inquiry'}
            </button>
          </form>
        </div>

      </div>

    </div>
  );
};

