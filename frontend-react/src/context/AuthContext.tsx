import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authService } from '../services/authService';
import { cartService } from '../services/cartService';
import { getAuthToken, getSessionToken } from '../services/apiClient';
import { TokenResponse, UserProfile, Address } from '../types';
import { useToast } from './ToastContext';

interface AuthContextType {
  user: TokenResponse | null;
  profile: UserProfile | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isStaff: boolean;
  isLoading: boolean;
  authModalOpen: boolean;
  authModalMode: 'login' | 'register' | 'otp';
  otpIdentifier: string;
  login: (identifier: string, pass: string) => Promise<boolean>;
  register: (data: { email: string; phone_number: string; password: string; first_name: string; last_name: string }) => Promise<boolean>;
  verifyOtp: (code: string) => Promise<boolean>;
  logout: () => void;
  openAuthModal: (mode?: 'login' | 'register' | 'otp', identifier?: string) => void;
  closeAuthModal: () => void;
  refreshProfile: () => Promise<void>;
  addresses: Address[];
  loadAddresses: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<TokenResponse | null>(() => {
    const saved = localStorage.getItem('hwg_auth_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | 'otp'>('login');
  const [otpIdentifier, setOtpIdentifier] = useState<string>('');

  const { showToast } = useToast();

  const isAuthenticated = !!user && !!getAuthToken();
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';
  const isStaff = isAdmin || user?.role === 'INVENTORY_MANAGER' || user?.role === 'FULFILMENT_MANAGER' || user?.role === 'CATALOGUE_MANAGER';

  const refreshProfile = useCallback(async () => {
    if (!getAuthToken()) {
      setProfile(null);
      setIsLoading(false);
      return;
    }
    try {
      const p = await authService.getProfile();
      setProfile(p);
    } catch {
      // Token might be expired or invalid
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadAddresses = useCallback(async () => {
    if (!getAuthToken()) return;
    try {
      const addrs = await authService.getAddresses();
      setAddresses(addrs);
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    refreshProfile();
    loadAddresses();

    const handleExpired = () => {
      setUser(null);
      setProfile(null);
      showToast('Session expired. Please sign in again.', 'warning');
    };

    window.addEventListener('hwg:auth-expired', handleExpired);
    return () => window.removeEventListener('hwg:auth-expired', handleExpired);
  }, [refreshProfile, loadAddresses, showToast]);

  const openAuthModal = (mode: 'login' | 'register' | 'otp' = 'login', identifier: string = '') => {
    setAuthModalMode(mode);
    setOtpIdentifier(identifier);
    setAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setAuthModalOpen(false);
  };

  const login = async (identifier: string, pass: string): Promise<boolean> => {
    try {
      const res = await authService.login(identifier, pass);
      setUser(res);
      showToast(`Welcome back, ${res.first_name}!`, 'success', 'Sign In Successful');
      closeAuthModal();

      // Merge guest cart if items exist
      const sessionToken = getSessionToken();
      if (sessionToken) {
        try {
          await cartService.mergeCart(sessionToken);
        } catch {
          // Non-critical
        }
      }

      await refreshProfile();
      await loadAddresses();
      return true;
    } catch (err: any) {
      showToast(err.message || 'Login failed', 'error', 'Authentication Error');
      return false;
    }
  };

  const register = async (data: {
    email: string;
    phone_number: string;
    password: string;
    first_name: string;
    last_name: string;
  }): Promise<boolean> => {
    try {
      const res = await authService.register(data);
      setUser(res);
      showToast('Account created! A 6-digit OTP has been dispatched to your mobile & email.', 'success', 'Registration Successful');
      openAuthModal('otp', data.email);
      return true;
    } catch (err: any) {
      showToast(err.message || 'Registration failed', 'error', 'Registration Error');
      return false;
    }
  };

  const verifyOtp = async (code: string): Promise<boolean> => {
    try {
      const res = await authService.verifyOtp(otpIdentifier, code);
      setUser(res);
      showToast('Phone and email verified successfully!', 'success', 'Verification Complete');
      closeAuthModal();
      await refreshProfile();
      return true;
    } catch (err: any) {
      showToast(err.message || 'Invalid OTP code', 'error', 'Verification Failed');
      return false;
    }
  };

  const logout = () => {
    authService.logout();
    setUser(null);
    setProfile(null);
    setAddresses([]);
    showToast('You have been signed out.', 'info');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isAuthenticated,
        isAdmin,
        isStaff,
        isLoading,
        authModalOpen,
        authModalMode,
        otpIdentifier,
        login,
        register,
        verifyOtp,
        logout,
        openAuthModal,
        closeAuthModal,
        refreshProfile,
        addresses,
        loadAddresses,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

