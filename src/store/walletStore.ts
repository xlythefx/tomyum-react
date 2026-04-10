import { create } from 'zustand';

interface Token {
  id: string;
  name: string;
  symbol: string;
  balance: number;
  value: number;
  price: number;
  change24h: number;
  icon: string;
}

interface Activity {
  id: string;
  type: 'send' | 'receive' | 'swap';
  token?: string;
  fromToken?: string;
  toToken?: string;
  amount?: number;
  fromAmount?: number;
  toAmount?: number;
  from?: string;
  to?: string;
  timestamp: string;
  status: 'pending' | 'completed' | 'failed';
}

interface WalletState {
  totalValue: number;
  change24h: number;
  tokens: Token[];
  activities: Activity[];
  selectedToken: Token | null;
  isLoading: boolean;
  setWalletData: (data: { totalValue: number; change24h: number; tokens: Token[] }) => void;
  setActivities: (activities: Activity[]) => void;
  setSelectedToken: (token: Token | null) => void;
  setLoading: (loading: boolean) => void;
}

export const useWalletStore = create<WalletState>((set) => ({
  totalValue: 0,
  change24h: 0,
  tokens: [],
  activities: [],
  selectedToken: null,
  isLoading: false,
  
  setWalletData: (data) => set({
    totalValue: data.totalValue,
    change24h: data.change24h,
    tokens: data.tokens,
  }),
  
  setActivities: (activities) => set({ activities }),
  setSelectedToken: (token) => set({ selectedToken: token }),
  setLoading: (loading) => set({ isLoading: loading }),
}));