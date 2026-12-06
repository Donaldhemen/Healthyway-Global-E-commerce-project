import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { orderService } from '../services/orderService';
import { returnService } from '../services/returnService';
import { OrderSummary, ReturnRequest, Address } from '../types';
import { CurrencyDisplay } from '../components/common/CurrencyDisplay';
import { NIGERIAN_STATES_AND_LGAS } from '../data/nigeriaData';
import { useToast } from '../context/ToastContext';

interface CustomerAccountPageProps {
  onViewInvoice: (orderNumber: string) => void;
  onTrackOrder: (waybillOrOrder: string) => void;
}

export const CustomerAccountPage: React.FC<CustomerAccountPageProps> = ({
  onViewInvoice,
  onTrackOrder,
}) => {
  const { user, profile, addresses, loadAddresses, openAuthModal, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<'orders' | 'addresses' | 'returns' | 'profile'>('orders');
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [returns, setReturns] = useState<ReturnRequest[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Address creation form
  const [showAddressForm, setShowAddressForm] = useState<boolean>(false);
  const [addrName, setAddrName] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('Lagos');
  const [addrState, setAddrState] = useState('Lagos');
  const [addrLga, setAddrLga] = useState('Eti-Osa');
  const [addrDefault, setAddrDefault] = useState(true);

  // RMA Return submission form
  const [showRmaForm, setShowRmaForm] = useState(false);
  const [rmaOrderId, setRmaOrderId] = useState('');
  const [rmaReason, setRmaReason] = useState('MALFUNCTION_DEFECT');
  const [rmaNotes, setRmaNotes] = useState('');
  const [rmaProofUrl, setRmaProofUrl] = useState('');
  const [isSubmittingRma, setIsSubmittingRma] = useState(false);

  const { showToast } = useToast();

  useEffect(() => {
    if (!user) return;
    setIsLoading(true);
    Promise.all([orderService.listOrders(), returnService.listReturns()])
      .then(([ords, retList]) => {
        setOrders(ords);
        setReturns(retList);
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, [user]);

  if (!user) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 bg-white rounded-3xl border border-slate-100 shadow-subtle text-center text-xs space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center mx-auto text-xl">
          🔒
        </div>
        <h3 className="text-base font-extrabold text-slate-900">Sign In Required</h3>
        <p className="text-slate-500">Please sign in to access your Healthy Way Global customer portal and order history.</p>
        <button
          onClick={() => openAuthModal('login')}
          className="w-full py-3 rounded-xl bg-brand-800 text-white font-bold"
        >
          Sign In / Create Account
        </button>
      </div>
    );
  }

  const handleCreateAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await authService.createAddress({
        recipient_name: addrName.trim(),
        phone_number: addrPhone.trim(),
        street_address: addrStreet.trim(),
        city: addrCity.trim(),
        state: addrState.trim(),
        lga: addrLga.trim(),
        is_default: addrDefault,
      });
      showToast('Delivery address added successfully!', 'success');
      setShowAddressForm(false);
      await loadAddresses();
    } catch (err: any) {
      showToast(err.message || 'Could not save address', 'error');
    }
  };

  const handleFileRma = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rmaOrderId.trim()) return;
    setIsSubmittingRma(true);
    try {
      const res = await returnService.submitReturn({
        order_id: rmaOrderId.trim(),
        reason: rmaReason,
        customer_notes: rmaNotes.trim() || undefined,
        proof_media_url: rmaProofUrl.trim() || undefined,
      });
      showToast(`RMA claim submitted for Order ${res.order_number}! Staff technical inspection initiated.`, 'success', 'RMA Filed');
      setReturns((prev) => [res, ...prev]);
      setShowRmaForm(false);
      setRmaNotes('');
      setRmaProofUrl('');
    } catch (err: any) {
      showToast(err.message || 'Could not file return claim', 'error');
    } finally {
      setIsSubmittingRma(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* User Header Profile Card */}
      <div className="p-8 rounded-3xl bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-premium">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-brand-700 text-white font-black text-2xl flex items-center justify-center shadow-lg">
            {user.first_name.charAt(0)}
          </div>
          <div>
            <h1 className="text-xl font-black text-white">{user.first_name} {user.last_name}</h1>
            <p className="text-xs text-slate-400">{user.email} • {profile?.phone_number || 'No phone registered'}</p>
            <div className="flex items-center gap-2 mt-1">
              <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-emerald-950 text-emerald-300 border border-emerald-800">
                {user.role}
              </span>
              <span className="text-[11px] text-emerald-400 font-bold">✓ Verified Phone & Email</span>
            </div>
          </div>
        </div>

        <button
          onClick={logout}
          className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs self-start sm:self-auto"
        >
          Sign Out
        </button>
      </div>

      {/* Tabs Navigation */}
      <div className="flex border-b border-slate-200 gap-6 text-xs font-bold text-slate-500 overflow-x-auto pb-1">
        {[
          { id: 'orders', label: `Order History (${orders.length})` },
          { id: 'addresses', label: `Address Book (${addresses.length})` },
          { id: 'returns', label: `7-Day RMA Returns (${returns.length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id as any)}
            className={`pb-3 border-b-2 transition-colors whitespace-nowrap ${
              activeTab === t.id
                ? 'border-brand-700 text-brand-900 font-black'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: ORDER HISTORY */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          {isLoading ? (
            <div className="py-16 text-center text-xs text-slate-400">Loading order history...</div>
          ) : orders.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-100 text-slate-500 space-y-2">
              <p className="font-bold text-sm text-slate-700">No past orders found</p>
              <p className="text-xs text-slate-400">Orders placed on Healthy Way Global will appear here with invoices & tracking.</p>
              <a href="/shop" className="inline-block mt-2 px-5 py-2.5 rounded-xl bg-brand-800 text-white font-bold text-xs">
                Explore Equipment Catalogue
              </a>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((ord) => (
                <div
                  key={ord.id}
                  className="p-5 rounded-2xl bg-white border border-slate-100 shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-black text-slate-900 text-sm">{ord.order_number}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                        ord.order_status === 'PAID'
                          ? 'bg-emerald-100 text-emerald-800'
                          : ord.order_status === 'DELIVERED'
                          ? 'bg-blue-100 text-blue-800'
                          : ord.order_status === 'REFUNDED'
                          ? 'bg-purple-100 text-purple-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}>
                        {ord.order_status}
                      </span>
                    </div>
                    <p className="text-slate-500 text-[11px]">
                      Placed on {new Date(ord.created_at).toLocaleDateString('en-GB')} • {ord.total_items} items
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <CurrencyDisplay amount={ord.grand_total_ngn} className="font-black text-slate-900 text-base" />
                    
                    <div className="flex gap-2">
                      <button
                        onClick={() => onViewInvoice(ord.order_number)}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs"
                      >
                        Invoice
                      </button>
                      <button
                        onClick={() => onTrackOrder(ord.order_number)}
                        className="px-3.5 py-1.5 rounded-xl bg-brand-800 hover:bg-brand-900 text-white font-bold text-xs"
                      >
                        Track
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ADDRESS BOOK */}
      {activeTab === 'addresses' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="font-black text-slate-900 text-sm">Saved Nigerian Delivery Addresses</h3>
            <button
              onClick={() => setShowAddressForm(!showAddressForm)}
              className="px-4 py-2 rounded-xl bg-brand-800 text-white font-bold text-xs"
            >
              {showAddressForm ? 'Cancel' : '+ Add New Address'}
            </button>
          </div>

          {showAddressForm && (
            <form onSubmit={handleCreateAddress} className="p-6 rounded-3xl bg-white border border-slate-200 shadow-subtle space-y-4 text-xs">
              <h4 className="font-black text-slate-900">Add Verified Delivery Address</h4>
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Recipient Name *</label>
                  <input
                    type="text"
                    required
                    value={addrName}
                    onChange={(e) => setAddrName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Contact Phone *</label>
                  <input
                    type="tel"
                    required
                    value={addrPhone}
                    onChange={(e) => setAddrPhone(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Street Address *</label>
                <input
                  type="text"
                  required
                  placeholder="Street name, flat/house number, estate"
                  value={addrStreet}
                  onChange={(e) => setAddrStreet(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">State *</label>
                  <select
                    value={addrState}
                    onChange={(e) => {
                      setAddrState(e.target.value);
                      const lgas = NIGERIAN_STATES_AND_LGAS[e.target.value] || [];
                      setAddrLga(lgas[0] || '');
                    }}
                    className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs"
                  >
                    {Object.keys(NIGERIAN_STATES_AND_LGAS).map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">LGA *</label>
                  <select
                    value={addrLga}
                    onChange={(e) => setAddrLga(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs"
                  >
                    {(NIGERIAN_STATES_AND_LGAS[addrState] || []).map((lg) => (
                      <option key={lg} value={lg}>{lg}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">City / Town</label>
                  <input
                    type="text"
                    value={addrCity}
                    onChange={(e) => setAddrCity(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-brand-800 text-white font-bold text-xs"
              >
                Save Delivery Address
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {addresses.map((a) => (
              <div key={a.id} className="p-5 rounded-2xl bg-white border border-slate-100 shadow-subtle text-xs space-y-1 relative">
                {a.is_default && (
                  <span className="absolute top-4 right-4 px-2 py-0.5 rounded text-[10px] font-black uppercase bg-brand-100 text-brand-800">
                    Default
                  </span>
                )}
                <p className="font-extrabold text-slate-900">{a.recipient_name}</p>
                <p className="text-slate-600">{a.street_address}</p>
                <p className="text-slate-500">{a.lga}, {a.city}, {a.state} State</p>
                <p className="text-slate-400 font-mono text-[11px] pt-1">📞 {a.phone_number}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: 7-DAY RETURNS PORTAL (FR-RET-01..04) */}
      {activeTab === 'returns' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="font-black text-slate-900 text-sm">7-Day Post-Delivery Warranty & RMA Portal</h3>
              <p className="text-slate-500 text-xs">Healthy Way Global honors verified defect claims within 7 days of delivery.</p>
            </div>
            <button
              onClick={() => setShowRmaForm(!showRmaForm)}
              className="px-4 py-2 rounded-xl bg-brand-800 text-white font-bold text-xs"
            >
              {showRmaForm ? 'Cancel' : '+ File Return Claim'}
            </button>
          </div>

          {showRmaForm && (
            <form onSubmit={handleFileRma} className="p-6 rounded-3xl bg-white border border-slate-200 shadow-subtle space-y-4 text-xs">
              <h4 className="font-black text-slate-900">Submit Return & Technical Inspection Request</h4>
              
              <div>
                <label className="block text-slate-700 font-bold mb-1">Target Order Number *</label>
                <input
                  type="text"
                  required
                  placeholder="HWG-ORD-..."
                  value={rmaOrderId}
                  onChange={(e) => setRmaOrderId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Reason for Claim *</label>
                <select
                  value={rmaReason}
                  onChange={(e) => setRmaReason(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-semibold"
                >
                  <option value="MALFUNCTION_DEFECT">Factory Malfunction / Power Board Defect</option>
                  <option value="DAMAGED_IN_TRANSIT">Cosmetic / Structural Damage on Delivery</option>
                  <option value="INCORRECT_SPECIFICATION">Received Incorrect Model / Variant</option>
                  <option value="MISSING_ATTACHMENTS">Missing Massage Heads / Accessories</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Explanation of Defect</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Describe the issue encountered during startup or usage..."
                  value={rmaNotes}
                  onChange={(e) => setRmaNotes(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Diagnostic Video / Photo URL (Optional)</label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={rmaProofUrl}
                  onChange={(e) => setRmaProofUrl(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmittingRma}
                className="px-6 py-2.5 rounded-xl bg-slate-900 text-white font-bold text-xs disabled:opacity-40"
              >
                {isSubmittingRma ? 'Submitting...' : 'Dispatch RMA Claim'}
              </button>
            </form>
          )}

          <div className="space-y-3">
            {returns.length === 0 ? (
              <p className="text-center py-10 text-slate-400 text-xs">No active or historical return claims filed.</p>
            ) : (
              returns.map((r) => (
                <div key={r.id} className="p-5 rounded-2xl bg-white border border-slate-100 shadow-subtle text-xs space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-mono font-bold text-slate-900">Order: {r.order_number}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                      r.status === 'REFUNDED'
                        ? 'bg-purple-100 text-purple-800'
                        : r.status === 'APPROVED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {r.status}
                    </span>
                  </div>
                  <p className="font-semibold text-slate-800">Reason: {r.reason}</p>
                  {r.customer_notes && <p className="text-slate-600 italic">"{r.customer_notes}"</p>}
                  {r.admin_notes && (
                    <div className="p-2 bg-slate-50 rounded-lg text-slate-700 border border-slate-200 text-[11px]">
                      <strong>Staff QA Sign-Off:</strong> {r.admin_notes}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

    </div>
  );
};

