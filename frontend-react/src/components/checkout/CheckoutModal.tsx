import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { CurrencyDisplay } from '../common/CurrencyDisplay';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { checkoutService } from '../../services/checkoutService';
import { NIGERIAN_STATES_AND_LGAS } from '../../data/nigeriaData';
import { ShippingOption, PaymentInitResponse } from '../../types';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPaymentInitiated: (paymentData: PaymentInitResponse) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  onPaymentInitiated,
}) => {
  const { items, subtotalNgn, refreshCart } = useCart();
  const { user, profile, addresses } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('Lekki');
  const [state, setState] = useState('Lagos');
  const [lga, setLga] = useState('Eti-Osa');
  const [promoCode, setPromoCode] = useState('');
  const [paymentChannel, setPaymentChannel] = useState<'BANK_TRANSFER' | 'CARD' | 'USSD'>('BANK_TRANSFER');
  const [customerNotes, setCustomerNotes] = useState('');

  const [shippingOptions, setShippingOptions] = useState<ShippingOption[]>([]);
  const [selectedCarrier, setSelectedCarrier] = useState<string>('GIG Logistics');
  const [deliveryFee, setDeliveryFee] = useState<number>(0);
  const [isFreeShipping, setIsFreeShipping] = useState<boolean>(false);
  const [isCalculatingShipping, setIsCalculatingShipping] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Autofill user profile if logged in
  useEffect(() => {
    if (user) {
      setName(`${user.first_name} ${user.last_name}`);
      setEmail(user.email);
    }
    if (profile?.phone_number) {
      setPhone(profile.phone_number);
    }
    if (addresses.length > 0) {
      const def = addresses.find((a) => a.is_default) || addresses[0];
      setStreet(def.street_address);
      setCity(def.city);
      setState(def.state);
      setLga(def.lga);
    }
  }, [user, profile, addresses]);

  // Total weight estimate
  const totalWeightKg = items.reduce((acc, it) => acc + (it.quantity * 2.0), 0);
  const hasHeavyEquipment = totalWeightKg >= 75; // BR-05 rule

  // Calculate shipping matrix when state/lga/subtotal changes
  useEffect(() => {
    if (!state || !lga) return;
    setIsCalculatingShipping(true);
    checkoutService
      .calculateShipping(state, lga, totalWeightKg, subtotalNgn)
      .then((res) => {
        setIsFreeShipping(res.is_free_shipping);
        setShippingOptions(res.options);
        if (res.options.length > 0) {
          const chosen = res.is_free_shipping ? res.options[0] : res.options[0];
          setSelectedCarrier(chosen.carrier_name);
          setDeliveryFee(chosen.rate_ngn);
        }
      })
      .catch(() => {
        setDeliveryFee(state === 'Lagos' ? 2500 : 4500);
      })
      .finally(() => {
        setIsCalculatingShipping(false);
      });
  }, [state, lga, totalWeightKg, subtotalNgn]);

  if (!isOpen) return null;

  const lgaOptions = NIGERIAN_STATES_AND_LGAS[state] || [];

  const handleStateChange = (newState: string) => {
    setState(newState);
    const newLgas = NIGERIAN_STATES_AND_LGAS[newState] || [];
    setLga(newLgas[0] || '');
  };

  const handleCarrierChange = (carrierName: string) => {
    setSelectedCarrier(carrierName);
    const matched = shippingOptions.find((o) => o.carrier_name === carrierName);
    if (matched) {
      setDeliveryFee(matched.rate_ngn);
    }
  };

  const grandTotal = Math.max(0, subtotalNgn + deliveryFee);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) {
      showToast('Your shopping cart is empty.', 'warning');
      return;
    }
    if (!name || !email || !phone || !street || !state || !lga) {
      showToast('Please fill all required delivery address fields.', 'warning');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await checkoutService.initiateCheckout({
        customer_name: name.trim(),
        customer_email: email.trim(),
        customer_phone: phone.trim(),
        shipping_street: street.trim(),
        shipping_city: city.trim(),
        shipping_state: state.trim(),
        shipping_lga: lga.trim(),
        shipping_carrier: selectedCarrier,
        promo_code: promoCode.trim() || undefined,
        payment_channel: paymentChannel,
        customer_notes: customerNotes.trim() || undefined,
      });

      await refreshCart();
      onClose();
      onPaymentInitiated(res);
    } catch (err: any) {
      showToast(err.message || 'Checkout failed. Please review your cart.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Secure Express Checkout"
      subtitle="15-minute real-time inventory reservation lock • Nationwide Nigerian delivery"
      maxWidth="3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-6 text-xs">
        
        {/* Heavy Equipment Assembly Notice (BR-05) */}
        {hasHeavyEquipment && (
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-2.5">
            <span className="text-base">🔧</span>
            <div>
              <p className="font-extrabold text-xs">Complimentary Professional Technician Assembly</p>
              <p className="text-[11px] text-amber-800 mt-0.5">
                Your order includes equipment weighing over 75kg. Our certified engineers will unbox, assemble, and test this unit free of charge within Lagos and Abuja municipal limits.
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Left Column: Customer & Delivery Information */}
          <div className="space-y-4">
            <h4 className="font-black text-slate-900 uppercase tracking-wider text-[11px] pb-1 border-b border-slate-100">
              1. Recipient & Contact Details
            </h4>
            
            <div>
              <label className="block text-slate-700 font-bold mb-1">Full Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Babatunde Fashola"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="tunde@example.ng"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-600"
                />
              </div>
              <div>
                <label className="block text-slate-700 font-bold mb-1">Nigerian Phone (+234) *</label>
                <input
                  type="tel"
                  required
                  placeholder="08031234567"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-600"
                />
              </div>
            </div>

            <h4 className="font-black text-slate-900 uppercase tracking-wider text-[11px] pt-3 pb-1 border-b border-slate-100">
              2. Delivery Address in Nigeria
            </h4>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Street Address *</label>
              <input
                type="text"
                required
                placeholder="Plot Number, Street Name, Estate/Landmark"
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-600"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-slate-700 font-bold mb-1">State *</label>
                <select
                  value={state}
                  onChange={(e) => handleStateChange(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-2 py-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-brand-600"
                >
                  {Object.keys(NIGERIAN_STATES_AND_LGAS).map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">LGA *</label>
                <select
                  value={lga}
                  onChange={(e) => setLga(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-2 py-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-brand-600"
                >
                  {lgaOptions.map((lg) => (
                    <option key={lg} value={lg}>
                      {lg}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">City / Town</label>
                <input
                  type="text"
                  placeholder="e.g. Lekki"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2 py-2 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Special Delivery Notes (Optional)</label>
              <textarea
                rows={2}
                placeholder="Gate code, landmark, or preferred delivery hours..."
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-600"
              />
            </div>
          </div>

          {/* Right Column: Courier, Payment Channel & Order Summary */}
          <div className="space-y-4 bg-slate-50/80 p-5 rounded-2xl border border-slate-200/80 flex flex-col justify-between">
            <div>
              <h4 className="font-black text-slate-900 uppercase tracking-wider text-[11px] pb-1 border-b border-slate-200">
                3. Courier Dispatch Method
              </h4>

              {isCalculatingShipping ? (
                <div className="py-4 text-center text-slate-400 text-xs">
                  Calculating volumetric courier rates...
                </div>
              ) : (
                <div className="space-y-2 mt-2">
                  {shippingOptions.map((opt) => (
                    <label
                      key={opt.carrier_code}
                      className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                        selectedCarrier === opt.carrier_name
                          ? 'border-brand-700 bg-brand-50/60 ring-1 ring-brand-700'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="radio"
                          name="shipping_carrier"
                          checked={selectedCarrier === opt.carrier_name}
                          onChange={() => handleCarrierChange(opt.carrier_name)}
                          className="text-brand-700 focus:ring-brand-600"
                        />
                        <div>
                          <p className="font-bold text-slate-900">{opt.carrier_name}</p>
                          <p className="text-[10px] text-slate-500">{opt.estimated_delivery}</p>
                        </div>
                      </div>
                      <span className="font-black text-brand-900">
                        {opt.rate_ngn === 0 ? 'FREE' : <CurrencyDisplay amount={opt.rate_ngn} />}
                      </span>
                    </label>
                  ))}
                </div>
              )}

              <h4 className="font-black text-slate-900 uppercase tracking-wider text-[11px] pt-4 pb-1 border-b border-slate-200">
                4. Paystack Payment Channel
              </h4>

              <div className="grid grid-cols-3 gap-2 mt-2">
                {[
                  { id: 'BANK_TRANSFER', label: 'Bank Transfer' },
                  { id: 'CARD', label: 'Card (Verve/Visa)' },
                  { id: 'USSD', label: 'USSD Code' },
                ].map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setPaymentChannel(ch.id as any)}
                    className={`py-2 px-2 rounded-xl border text-center font-bold text-[11px] transition-all ${
                      paymentChannel === ch.id
                        ? 'border-brand-700 bg-brand-900 text-white shadow-sm'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {ch.label}
                  </button>
                ))}
              </div>

              {/* Order Totals Summary */}
              <div className="pt-4 mt-4 border-t border-slate-200 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal ({items.length} items):</span>
                  <CurrencyDisplay amount={subtotalNgn} className="font-bold text-slate-900" />
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Delivery Fee:</span>
                  <span className="font-bold text-slate-900">
                    {deliveryFee === 0 ? 'FREE' : <CurrencyDisplay amount={deliveryFee} />}
                  </span>
                </div>
                <div className="flex justify-between text-base font-black text-slate-900 pt-2 border-t border-slate-200">
                  <span>Grand Total:</span>
                  <CurrencyDisplay amount={grandTotal} className="text-brand-900" />
                </div>
              </div>
            </div>

            {/* Submit Action */}
            <div className="pt-4">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-brand-900 via-brand-800 to-brand-700 hover:from-brand-950 hover:to-brand-800 text-white font-extrabold text-xs shadow-lg shadow-brand-900/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Reserving Stock & Generating Invoice...</span>
                  </>
                ) : (
                  <>
                    <span>Confirm Order & Pay with Paystack</span>
                    <span>&rarr;</span>
                  </>
                )}
              </button>
              <p className="text-[10px] text-slate-400 text-center mt-2">
                🔒 15-Minute inventory lock placed upon initiation.
              </p>
            </div>

          </div>

        </div>
      </form>
    </Modal>
  );
};

