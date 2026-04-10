import { create } from 'zustand';

interface SwapQuote {
  fromToken: string;
  toToken: string;
  fromAmount: number;
  toAmount: number;
  price: number;
  priceImpact: number;
  fee: number;
  route: string[];
  estimatedTime: number;
}

interface SwapState {
  fromToken: string | null;
  toToken: string | null;
  fromAmount: string;
  toAmount: string;
  slippage: number;
  quote: SwapQuote | null;
  isLoading: boolean;
  setFromToken: (token: string) => void;
  setToToken: (token: string) => void;
  setFromAmount: (amount: string) => void;
  setToAmount: (amount: string) => void;
  setSlippage: (slippage: number) => void;
  setQuote: (quote: SwapQuote | null) => void;
  setLoading: (loading: boolean) => void;
  flipTokens: () => void;
}

export const useSwapStore = create<SwapState>((set) => ({
  fromToken: null,
  toToken: null,
  fromAmount: '',
  toAmount: '',
  slippage: 0.5,
  quote: null,
  isLoading: false,
  
  setFromToken: (token) => set({ fromToken: token }),
  setToToken: (token) => set({ toToken: token }),
  setFromAmount: (amount) => set({ fromAmount: amount }),
  setToAmount: (amount) => set({ toAmount: amount }),
  setSlippage: (slippage) => set({ slippage }),
  setQuote: (quote) => set({ quote }),
  setLoading: (loading) => set({ isLoading: loading }),
  
  flipTokens: () => set((state) => ({
    fromToken: state.toToken,
    toToken: state.fromToken,
    fromAmount: state.toAmount,
    toAmount: state.fromAmount,
  })),
}));