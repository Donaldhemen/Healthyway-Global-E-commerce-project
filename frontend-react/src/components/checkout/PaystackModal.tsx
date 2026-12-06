import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { CurrencyDisplay } from '../common/CurrencyDisplay';
import { paymentService } from '../../services/paymentService';
import { useToast } from '../../context/ToastContext';
import { PaymentVerifyResponse } from '../../types';

interface PaystackModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderNumber: string;
  paymentReference: string;
  amountNgn: number;
  onPaymentSuccess: (res: PaymentVerifyResponse) => void;
}

export const PaystackModal: React.FC<PaystackModalProps> = ({
  isOpen,
  onClose,
  orderNumber,
  paymentReference,
  amountNgn,
  onPaymentSuccess,
}) => {
  const [tab, setTab] = useState<'transfer' | 'card' | 'ussd'>('transfer');
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const { showToast } = useToast();

  if (!isOpen) return null;

  // Realistic Nigerian Virtual Account details
  const virtualAccount = {
    bankName: "Titan Trust Bank / Paystack",
    accountNumber: "029" + Math.abs(hashCode(paymentReference)).toString().padStart(7, '0').slice(0, 7),
    accountName: `HWG - ${orderNumber.slice(-8)}`,
  };

  function hashCode(str: string) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = (hash << 5) - hash + str.charCodeAt(i);
      hash |= 0;
    }
    return hash;
  }

  const handleCopyAccount = () => {
    navigator.clipboard.writeText(virtualAccount.accountNumber);
    showToast('Virtual account number copied to clipboard!', 'info');
  };

  const handleSimulatePayment = async () => {
    setIsVerifying(true);
    try {
      const res = await paymentService.verifyPayment(paymentReference);
      if (res.success) {
        showToast('Payment verified successfully! GIG Logistics waybill generated.', 'success', 'Payment Confirmed');
        onPaymentSuccess(res);
      } else {
        showToast(res.message || 'Payment not confirmed yet.', 'warning');
      }
    } catch (err: any) {
      showToast(err.message || 'Payment verification failed', 'error');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse"></span>
          <span>Paystack Gateway Checkout</span>
        </div>
      }
      subtitle={`Order: ${orderNumber} | Secured 256-Bit SSL`}
      maxWidth="md"
    >
      <div className="space-y-5 text-xs">
        
        {/* Total Amount Banner */}
        <div className="p-4 rounded-2xl bg-slate-950 text-white flex items-center justify-between shadow-md">
          <div>
            <p className="text-[11px] text-slate-400 font-medium">Amount to Authorize:</p>
            <CurrencyDisplay amount={amountNgn} className="text-xl font-black text-cyan-300" />
          </div>
          <span className="text-[10px] font-mono bg-slate-800 text-slate-300 px-2.5 py-1 rounded-lg">
            REF: {paymentReference.slice(-10)}
          </span>
        </div>

        {/* Payment Channels Tabs */}
        <div className="flex border-b border-slate-200">
          <button
            onClick={() => setTab('transfer')}
            className={`flex-1 py-2.5 text-center font-bold border-b-2 transition-colors ${
              tab === 'transfer'
                ? 'border-cyan-600 text-cyan-800 bg-cyan-50/50'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Bank Transfer
          </button>
          <button
            onClick={() => setTab('card')}
            className={`flex-1 py-2.5 text-center font-bold border-b-2 transition-colors ${
              tab === 'card'
                ? 'border-cyan-600 text-cyan-800 bg-cyan-50/50'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Debit Card
          </button>
          <button
            onClick={() => setTab('ussd')}
            className={`flex-1 py-2.5 text-center font-bold border-b-2 transition-colors ${
              tab === 'ussd'
                ? 'border-cyan-600 text-cyan-800 bg-cyan-50/50'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            USSD Code
          </button>
        </div>

        {/* Tab 1: Virtual Bank Transfer (Most popular in Nigeria) */}
        {tab === 'transfer' && (
          <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
            <p className="text-[11px] text-slate-600 font-semibold leading-relaxed">
              Transfer exactly <CurrencyDisplay amount={amountNgn} className="font-bold text-slate-900" /> to this temporary virtual account via your Nigerian banking app:
            </p>
            
            <div className="space-y-1.5 bg-white p-3 rounded-xl border border-slate-200 font-mono text-xs">
              <div className="flex justify-between text-slate-500 text-[11px]">
                <span>Bank:</span>
                <span className="font-bold text-slate-800">{virtualAccount.bankName}</span>
              </div>
              <div className="flex justify-between items-center text-slate-900 pt-1 border-t border-slate-100">
                <span className="text-slate-500 text-[11px]">Account Number:</span>
                <div className="flex items-center gap-2">
                  <span className="font-black text-sm tracking-wider text-cyan-700">{virtualAccount.accountNumber}</span>
                  <button
                    onClick={handleCopyAccount}
                    className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-700 font-sans"
                  >
                    Copy
                  </button>
                </div>
              </div>
              <div className="flex justify-between text-slate-500 text-[11px] pt-1 border-t border-slate-100">
                <span>Beneficiary:</span>
                <span className="font-bold text-slate-800">{virtualAccount.accountName}</span>
              </div>
            </div>

            <p className="text-[10px] text-slate-400 text-center">
              Account expires in 15 minutes. Automatic confirmation upon bank credit.
            </p>
          </div>
        )}

        {/* Tab 2: Card Payment */}
        {tab === 'card' && (
          <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-bold text-slate-600">Accepted Nigerian Cards:</span>
              <div className="flex gap-1 text-[10px] font-black">
                <span className="px-1.5 py-0.5 bg-red-100 text-red-800 rounded">Mastercard</span>
                <span className="px-1.5 py-0.5 bg-blue-100 text-blue-800 rounded">Visa</span>
                <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-800 rounded">Verve</span>
              </div>
            </div>
            <input
              type="text"
              placeholder="Card Number: 5399 •••• •••• ••••"
              className="w-full bg-white border border-slate-200 rounded-xl p-2.5 font-mono text-xs"
              defaultValue="5399 8492 0184 7291"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="MM/YY"
                className="bg-white border border-slate-200 rounded-xl p-2.5 font-mono text-xs"
                defaultValue="12/28"
              />
              <input
                type="password"
                placeholder="CVV"
                maxLength={3}
                className="bg-white border border-slate-200 rounded-xl p-2.5 font-mono text-xs"
                defaultValue="849"
              />
            </div>
            <p className="text-[10px] text-slate-400">
              Your card details are tokenized securely with Paystack. HWG never stores CVV or PIN.
            </p>
          </div>
        )}

        {/* Tab 3: USSD */}
        {tab === 'ussd' && (
          <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-center py-6">
            <p className="text-xs font-bold text-slate-700">Dial on your registered Nigerian mobile line:</p>
            <p className="font-mono text-lg font-black text-cyan-800 tracking-wider bg-white py-2 px-4 rounded-xl border border-slate-200 inline-block">
              *737*2*{amountNgn}*8492#
            </p>
            <p className="text-[10px] text-slate-400">
              Supports GTBank (*737#), Zenith (*966#), Access (*901#), UBA (*919#).
            </p>
          </div>
        )}

        {/* Simulate Payment Confirmation CTA */}
        <button
          onClick={handleSimulatePayment}
          disabled={isVerifying}
          className="w-full py-3.5 rounded-2xl bg-cyan-600 hover:bg-cyan-700 text-white font-extrabold text-xs shadow-lg shadow-cyan-900/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {isVerifying ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Verifying NIBSS / Paystack Settlement...</span>
            </>
          ) : (
            <>
              <span>Confirm & Verify Transfer</span>
              <span>&rarr;</span>
            </>
          )}
        </button>

      </div>
    </Modal>
  );
};

