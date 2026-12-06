import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { useAuth } from '../../context/AuthContext';

export const AuthModal: React.FC = () => {
  const { authModalOpen, authModalMode, closeAuthModal, openAuthModal, login, register, verifyOtp, otpIdentifier } = useAuth();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  
  // Register fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  
  // OTP code
  const [otpCode, setOtpCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!authModalOpen) return null;

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    await login(identifier.trim(), password);
    setIsSubmitting(false);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    await register({
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      email: email.trim(),
      phone_number: phoneNumber.trim(),
      password,
    });
    setIsSubmitting(false);
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    await verifyOtp(otpCode.trim());
    setIsSubmitting(false);
  };

  if (authModalMode === 'otp') {
    return (
      <Modal
        isOpen={authModalOpen}
        onClose={closeAuthModal}
        title="Verify 6-Digit OTP"
        subtitle={`Dispatched to ${otpIdentifier || 'your phone & email'}`}
        maxWidth="sm"
      >
        <form onSubmit={handleOtpSubmit} className="space-y-4 text-xs">
          <p className="text-slate-600 leading-relaxed text-center">
            Enter the 6-digit security code sent to verify your Nigerian phone number. (Demo Code: <strong className="text-brand-800 font-mono">849201</strong>)
          </p>

          <input
            type="text"
            required
            maxLength={6}
            placeholder="849201"
            value={otpCode}
            onChange={(e) => setOtpCode(e.target.value)}
            className="w-full text-center text-2xl font-mono tracking-widest py-3 border border-slate-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-brand-600"
          />

          <button
            type="submit"
            disabled={isSubmitting || otpCode.length !== 6}
            className="w-full py-3 rounded-xl bg-brand-800 hover:bg-brand-900 text-white font-bold disabled:opacity-40 transition-colors"
          >
            {isSubmitting ? 'Verifying...' : 'Verify & Continue'}
          </button>
        </form>
      </Modal>
    );
  }

  return (
    <Modal
      isOpen={authModalOpen}
      onClose={closeAuthModal}
      title={mode === 'login' ? 'Sign In to Healthy Way Global' : 'Create Customer Account'}
      subtitle={mode === 'login' ? 'Access your orders, wishlists, and express checkout' : 'Join Nigeria’s premier physical recovery club'}
      maxWidth="md"
    >
      <div className="space-y-5 text-xs">
        
        {/* Toggle Mode */}
        <div className="flex bg-slate-100 p-1 rounded-2xl">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`flex-1 py-2 text-center rounded-xl font-bold transition-all ${
              mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`flex-1 py-2 text-center rounded-xl font-bold transition-all ${
              mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            New Customer
          </button>
        </div>

        {mode === 'login' ? (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-slate-700 font-bold mb-1">Email Address or Phone Number</label>
              <input
                type="text"
                required
                placeholder="chidi@example.com or +234803..."
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-600"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-slate-700 font-bold">Password</label>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-slate-400 hover:text-slate-600 font-semibold text-[11px]"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-600"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 rounded-2xl bg-brand-800 hover:bg-brand-900 text-white font-bold text-xs shadow-md shadow-brand-900/20 transition-all disabled:opacity-40"
            >
              {isSubmitting ? 'Signing In...' : 'Sign In to Account'}
            </button>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-500 space-y-1">
              <p className="font-bold text-slate-700">Demo Accounts:</p>
              <p>• Admin: <code className="bg-slate-200 px-1 py-0.5 rounded text-slate-800">admin@healthywayglobal.ng</code> / <code className="bg-slate-200 px-1 py-0.5 rounded text-slate-800">AdminPassword@2026</code></p>
              <p>• Customer: <code className="bg-slate-200 px-1 py-0.5 rounded text-slate-800">chidi@example.com</code> / <code className="bg-slate-200 px-1 py-0.5 rounded text-slate-800">CustomerPassword@2026</code></p>
            </div>
          </form>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-700 font-bold mb-1">First Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ngozi"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-600"
                />
              </div>
              <div>
                <label className="block text-slate-700 font-bold mb-1">Last Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Eze"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Email Address *</label>
              <input
                type="email"
                required
                placeholder="ngozi@example.ng"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-600"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Nigerian Mobile Phone *</label>
              <input
                type="tel"
                required
                placeholder="+2348031234567 or 08031234567"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-600"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Create Password *</label>
              <input
                type="password"
                required
                placeholder="Minimum 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-600"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 rounded-2xl bg-brand-800 hover:bg-brand-900 text-white font-bold text-xs shadow-md shadow-brand-900/20 transition-all disabled:opacity-40 mt-2"
            >
              {isSubmitting ? 'Registering Account...' : 'Create Account & Receive OTP'}
            </button>
          </form>
        )}

      </div>
    </Modal>
  );
};

