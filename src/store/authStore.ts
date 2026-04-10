import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { clearWalletPinUnlocked } from '@/lib/pinSession';

interface User {
  uni_id: string;
  email: string;
  name: string;
  status: string;
  balance_thb: string;
  profile_image?: string;
  date_registered: string;
  is_verified?: boolean;
  auth_provider?: string;
  avatar_url?: string;
  bio?: string;
  wallet_pin_set?: boolean;
}

interface AuthState {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
  setAuth: (token: string, user: User) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      isAuthenticated: false,
      
      setAuth: (token, user) => set({
        token,
        user,
        isAuthenticated: true,
      }),
      
      logout: () => {
        clearWalletPinUnlocked();
        localStorage.removeItem('auth-storage');
        set({
          token: null,
          user: null,
          isAuthenticated: false,
        });
      },
    }),
    {
      name: 'auth-storage',
    }
  )
);