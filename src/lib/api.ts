import axios, { AxiosError } from 'axios';
import { useAuthStore } from '@/store/authStore';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api';

// Create axios instance
export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    if (error.response?.status === 401) {
      const responseData = error.response.data;
      const responseMessage =
        responseData && typeof responseData === 'object' && 'message' in responseData
          ? String(responseData.message)
          : undefined;

      // Don't redirect on login attempts - let the login component handle the error
      if (error.config?.url?.includes('/login') || error.config?.url?.includes('/google-signin')) {
        return Promise.reject(error);
      }

      // Only treat Laravel auth failures as session expiry.
      if (responseMessage === 'Unauthenticated.') {
        useAuthStore.getState().logout();
        window.location.href = '/login';
      }

      return Promise.reject(error);
    }
    
    // Suppress console errors for expected 400/403/429 responses
    if ((error.response?.status === 400 && 
         error.config?.url?.includes('/email/send-verification')) ||
        (error.response?.status === 403 && 
         error.response?.data && 
         typeof error.response.data === 'object' && 
         'message' in error.response.data &&
         error.response.data.message === 'Please verify your email before logging in') ||
        (error.response?.status === 429)) {
      // This is expected behavior, don't log as error
      return Promise.reject(error);
    }
    
    return Promise.reject(error);
  }
);


// API endpoints
export const authAPI = {
  
  login: async (email: string, password: string) => {
    const { data } = await api.post('/login', { email, password });
    return data;
  },
  
  register: async (
    name: string,
    email: string,
    password: string,
    pin: string,
  ) => {
    const { data } = await api.post('/register', { name, email, password, pin });
    return data;
  },
  
  logout: async () => {
    await api.post('/logout');
  },
  
  profile: async () => {
    const { data } = await api.get('/profile');
    return data;
  },

  updateProfile: async (payload: { name?: string; bio?: string }) => {
    const { data } = await api.put('/profile', payload);
    return data;
  },

  uploadAvatar: async (file: File) => {
    const formData = new FormData();
    formData.append('image', file);
    const { data } = await api.post('/profile/avatar', formData);
    return data;
  },

  removeAvatar: async () => {
    const { data } = await api.delete('/profile/avatar');
    return data;
  },

  verifyWalletPin: async (pin: string) => {
    const { data } = await api.post('/pin/verify', { pin });
    return data;
  },

  changeWalletPin: async (
    current_password: string,
    current_pin: string,
    pin: string,
  ) => {
    const { data } = await api.post('/pin/change', {
      current_password,
      current_pin,
      pin,
    });
    return data;
  },

  changePassword: async (current_password: string, password: string, password_confirmation: string) => {
    const { data } = await api.post('/password/change', {
      current_password,
      password,
      password_confirmation,
    });
    return data;
  },

  // Email verification methods
  sendVerificationCode: async (email: string) => {
    const { data } = await api.post('/email/send-verification', { email });
    return data;
  },

  verifyCode: async (email: string, code: string) => {
    const { data } = await api.post('/email/verify', { email, code });
    return data;
  },

  resendVerificationCode: async (email: string) => {
    const { data } = await api.post('/email/resend-verification', { email });
    return data;
  },

  // Google Sign-In
  googleSignIn: async (credential: string) => {
    const { data } = await api.post('/google-signin', { credential });
    return data;
  },

  // Password Reset
  forgotPassword: async (email: string) => {
    const { data } = await api.post('/password/forgot', { email });
    return data;
  },

  verifyResetCode: async (email: string, code: string) => {
    const { data } = await api.post('/password/verify-reset-code', { email, code });
    return data;
  },

  resetPassword: async (email: string, code: string, password: string, passwordConfirmation: string) => {
    const { data } = await api.post('/password/reset', { 
      email, 
      code, 
      password, 
      password_confirmation: passwordConfirmation 
    });
    return data;
  },

  requestEmailChange: async (new_email: string, password: string) => {
    const { data } = await api.post('/email/change', { new_email, password });
    return data;
  },

  confirmEmailChange: async (code: string) => {
    const { data } = await api.post('/email/change/verify', { code });
    return data;
  },
};

export const notificationAPI = {
  getAll: async () => {
    const { data } = await api.get('/notifications');
    return data;
  },

  getUnreadCount: async () => {
    const { data } = await api.get('/notifications/unread-count');
    return data;
  },

  markRead: async (id: number) => {
    const { data } = await api.post(`/notifications/${id}/read`);
    return data;
  },

  markAllRead: async () => {
    const { data } = await api.post('/notifications/read-all');
    return data;
  },
};

export const walletAPI = {
  getBalances: async () => {
    const { data } = await api.get('/wallet/balances');
    return data;
  },
  
  getActivity: async () => {
    const { data } = await api.get('/wallet/activity');
    return data;
  },
  
  sendTransaction: async (to: string, amount: number, token: string) => {
    const { data } = await api.post('/wallet/send', { to, amount, token });
    return data;
  },
};

export const swapAPI = {
  getQuote: async (from: string, to: string, amount: number) => {
    const { data } = await api.get('/swap/quote', {
      params: { from, to, amount },
    });
    return data;
  },
  
  submitSwap: async (quote: any) => {
    const { data } = await api.post('/swap/submit', quote);
    return data;
  },
  
  getTokens: async () => {
    const { data } = await api.get('/swap/tokens');
    return data;
  },
};

export const paymentMethodAPI = {
  getPaymentMethods: async () => {
    const { data } = await api.get('/payment-methods');
    return data;
  },
  
  addPaymentMethod: async (paymentData: {
    method_type: 'bank_account' | 'promptpay';
    bank_name?: string;
    bank_code?: string;
    account_number?: string;
    account_holder_name?: string;
    promptpay_id?: string;
    is_default?: boolean;
  }) => {
    const { data } = await api.post('/payment-methods', paymentData);
    return data;
  },

  updatePaymentMethod: async (
    id: number,
    paymentData: {
      method_type: 'bank_account' | 'promptpay';
      bank_name?: string;
      bank_code?: string;
      account_number?: string;
      account_holder_name?: string;
      promptpay_id?: string;
      is_default?: boolean;
      status?: 'active' | 'inactive';
    }
  ) => {
    const { data } = await api.put(`/payment-methods/${id}`, paymentData);
    return data;
  },
  
  deletePaymentMethod: async (id: number) => {
    const { data } = await api.delete(`/payment-methods/${id}`);
    return data;
  },
  
  setDefaultPaymentMethod: async (id: number) => {
    const { data } = await api.post(`/payment-methods/${id}/set-default`);
    return data;
  },
};

export const depositAPI = {
  create: async (crypto_amount: number, cryptocurrency: string) => {
    const { data } = await api.post('/deposit/create', { crypto_amount, cryptocurrency });
    return data;
  },

  getStatus: async (trackingId: string) => {
    const { data } = await api.get(`/deposit/status/${trackingId}`);
    return data;
  },
};

export const withdrawalAPI = {
  getRules: async () => {
    const { data } = await api.get('/withdrawal/rules');
    return data as {
      success: boolean;
      withdrawals_enabled: boolean;
      fee_percent: number;
      min_amount_thb: number;
      max_amount_thb: number;
      payout_provider_configured: boolean;
    };
  },

  create: async (payload: {
    amount_thb: number;
    /** Omit for direct scan-to-pay PromptPay transfer (no saved method needed). */
    payment_method_id?: number;
    bank_code?: string;
    /** Digits-only PromptPay; server strips dashes. Required when payment_method_id is omitted. */
    promptpay_id?: string;
    /** 6-digit wallet PIN — required by API for withdrawal. */
    pin: string;
  }) => {
    const { data } = await api.post('/withdrawal', payload);
    return data as {
      success: boolean;
      error?: string;
      xid?: string | null;
      data?: {
        merchant_order_id: string;
        amount_thb: number;
        fee_thb: number;
        total_debit_thb: number;
        provider: string;
        ledger_entry_id: number;
      };
    };
  },
};

export const ledgerEntryAPI = {
  createEntry: async (entryData: {
    type: 'CREDIT' | 'DEBIT' | 'CREDIT_HOLD' | 'DEBIT_HOLD' | 'REVERSAL';
    amount_thb: number;
    amount_crypto?: number;
    crypto_asset?: string;
    ref_id: string;
    idempotency_key: string;
    status?: 'pending' | 'completed' | 'failed';
    notes?: string;
  }) => {
    const { data } = await api.post('/ledger-entries', entryData);
    return data;
  },
  
  getEntries: async () => {
    const { data } = await api.get('/ledger-entries');
    return data;
  },
  
  getEntry: async (id: number) => {
    const { data } = await api.get(`/ledger-entries/${id}`);
    return data;
  },
  
  updateEntry: async (id: number, status: string, notes?: string) => {
    const { data } = await api.put(`/ledger-entries/${id}`, { status, notes });
    return data;
  },
  
  deleteEntry: async (id: number) => {
    const { data } = await api.delete(`/ledger-entries/${id}`);
    return data;
  },
  
  getBalanceSummary: async () => {
    const { data } = await api.get('/ledger-entries/balance/summary');
    return data;
  },
};