import axios, { AxiosError } from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api';

// Create axios instance for admin API
export const adminApi = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add admin auth token
adminApi.interceptors.request.use(
  (config) => {
    const adminAuth = localStorage.getItem('adminAuth');
    if (adminAuth) {
      const { token } = JSON.parse(adminAuth);
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

function isFailedAdminLoginRequest(error: AxiosError): boolean {
  if (error.response?.status !== 401) return false;
  const method = (error.config?.method ?? '').toLowerCase();
  if (method !== 'post') return false;
  const raw = error.config?.url ?? '';
  const path = raw.split('?')[0];
  return path === '/admin/login' || path.endsWith('/admin/login');
}

// Response interceptor for error handling
adminApi.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    if (error.response?.status === 401 && !isFailedAdminLoginRequest(error)) {
      localStorage.removeItem('adminAuth');
      window.location.href = '/admin/login';
    }

    return Promise.reject(error);
  }
);

// Admin API endpoints
export const adminAPI = {
  // Authentication
  login: async (email: string, password: string) => {
    const { data } = await adminApi.post('/admin/login', { email, password });
    return data;
  },

  verifyPassword: async (password: string) => {
    const { data } = await adminApi.post('/admin/verify-password', { password });
    return data;
  },

  changeOwnPassword: async (payload: {
    current_password: string;
    new_password: string;
    new_password_confirmation: string;
  }) => {
    const { data } = await adminApi.post('/admin/change-password', payload);
    return data;
  },

  getAdmins: async () => {
    const { data } = await adminApi.get('/admin/admins');
    return data;
  },

  createAdmin: async (payload: {
    email: string;
    password: string;
    name: string;
    role: 'admin' | 'staff';
    status?: 'active' | 'suspended';
  }) => {
    const { data } = await adminApi.post('/admin/admins', payload);
    return data;
  },

  resetAdminPassword: async (
    adminId: number,
    payload: {
      new_password: string;
      new_password_confirmation: string;
      actor_password: string;
    }
  ) => {
    const { data } = await adminApi.put(`/admin/admins/${adminId}/password`, payload);
    return data;
  },

  updateAdmin: async (
    adminId: number,
    payload: {
      name?: string;
      email?: string;
      role?: 'admin' | 'staff';
      status?: 'active' | 'suspended';
    }
  ) => {
    const { data } = await adminApi.put(`/admin/admins/${adminId}`, payload);
    return data;
  },

  deleteAdmin: async (adminId: number) => {
    const { data } = await adminApi.delete(`/admin/admins/${adminId}`);
    return data;
  },

  // Dashboard Statistics
  getLedgerStatistics: async () => {
    const { data } = await adminApi.get('/admin/ledger-entries-statistics');
    return data;
  },

  // User Management
  getUsers: async (params: {
    page?: number;
    per_page?: number;
    search?: string;
    status?: string;
    verified?: string;
  } = {}) => {
    const { data } = await adminApi.get('/admin/users', { params });
    return data;
  },

  getUsersStatistics: async () => {
    const { data } = await adminApi.get('/admin/users-statistics');
    return data;
  },

  updateUserStatus: async (userId: string, status: 'active' | 'suspended') => {
    const { data } = await adminApi.put(`/admin/users/${userId}/status`, { status });
    return data;
  },

  updateUserVerification: async (userId: string, isVerified: boolean) => {
    const { data } = await adminApi.put(`/admin/users/${userId}/verification`, { isVerified });
    return data;
  },

  // Transaction Management
  getTransactions: async (params: {
    page?: number;
    per_page?: number;
    search?: string;
    type?: string;
    status?: string;
  } = {}) => {
    const { data } = await adminApi.get('/admin/ledger-entries', { params });
    return data;
  },

  getTransactionsStatistics: async () => {
    const { data } = await adminApi.get('/admin/ledger-entries-statistics');
    return data;
  },

  exportTransactions: async (params: {
    search?: string;
    type?: string;
    status?: string;
  } = {}) => {
    const { data } = await adminApi.get('/admin/ledger-entries-export', { params });
    return data;
  },

  // Settings Management
  getSettings: async () => {
    const { data } = await adminApi.get('/admin/settings');
    return data;
  },

  updateGeneralSettings: async (settings: {
    site_name: string;
    site_description: string;
    maintenance_mode: boolean;
    registration_enabled: boolean;
  }) => {
    const { data } = await adminApi.put('/admin/settings/general', settings);
    return data;
  },

  updateSecuritySettings: async (settings: {
    withdrawals_enabled: boolean;
    max_withdrawal_limit: number;
    max_daily_withdrawal_limit: number;
    min_withdrawal_amount: number;
    withdrawal_fee: number;
  }) => {
    const { data } = await adminApi.put('/admin/settings/security', settings);
    return data;
  },

  updateNotificationSettings: async (settings: {
    email_notifications: boolean;
    push_notifications: boolean;
  }) => {
    const { data } = await adminApi.put('/admin/settings/notifications', settings);
    return data;
  },

  updateTradingSettings: async (settings: {
    trading_enabled: boolean;
    min_trade_amount: number;
    max_trade_amount: number;
    trading_fee: number;
  }) => {
    const { data } = await adminApi.put('/admin/settings/trading', settings);
    return data;
  },

  // API usage (aggregated from api_logs)
  getApiUsage: async (params: { time_range?: string } = {}) => {
    const { data } = await adminApi.get('/admin/api-usage', { params });
    return data;
  },
};
