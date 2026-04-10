import { useState } from 'react';
import { X, Search, Circle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSwapStore } from '@/store/swapStore';

interface TokenSelectModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'from' | 'to';
}

const tokens = [
  { 
    id: 'SOL', 
    name: 'Solana', 
    symbol: 'SOL', 
    balance: 45.678, 
    icon: 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/128/color/sol.png', 
    chain: 'Solana' 
  },
  { 
    id: 'THB', 
    name: 'Thai Baht', 
    symbol: 'THB', 
    balance: 178974.65, 
    icon: 'lucide', 
    chain: 'Fiat' 
  },
  { 
    id: 'BTC', 
    name: 'Bitcoin', 
    symbol: 'BTC', 
    balance: 0.0234, 
    icon: 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/128/color/btc.png', 
    chain: 'Bitcoin' 
  },
  { 
    id: 'ETH', 
    name: 'Ethereum', 
    symbol: 'ETH', 
    balance: 1.2567, 
    icon: 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/128/color/eth.png', 
    chain: 'Ethereum' 
  },
  { 
    id: 'USDC', 
    name: 'USD Coin', 
    symbol: 'USDC', 
    balance: 5000, 
    icon: 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/128/color/usdc.png', 
    chain: 'Solana' 
  },
  { 
    id: 'USDT', 
    name: 'Tether', 
    symbol: 'USDT', 
    balance: 3000, 
    icon: 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/128/color/usdt.png', 
    chain: 'Solana' 
  },
];

export const TokenSelectModal = ({ isOpen, onClose, type }: TokenSelectModalProps) => {
  const [searchQuery, setSearchQuery] = useState('');
  const { setFromToken, setToToken } = useSwapStore();
  
  const filteredTokens = tokens.filter(token =>
    token.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    token.symbol.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  const handleSelectToken = (tokenId: string) => {
    if (type === 'from') {
      setFromToken(tokenId);
    } else {
      setToToken(tokenId);
    }
    onClose();
  };
  
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
          />
          
          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed inset-0 flex items-center justify-center p-4 z-50"
          >
            <div className="w-full max-w-md bg-surface rounded-2xl p-6 max-h-[80vh] overflow-hidden flex flex-col shadow-2xl border border-border/50">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold">Select a token</h3>
              <button
                onClick={onClose}
                className="p-2 hover:bg-surface-hover rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            {/* Search */}
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name or symbol"
                className="w-full pl-10 pr-4 py-3 bg-bg border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand/50 focus:border-brand transition-all"
                autoFocus
              />
            </div>
            
            {/* Token List */}
            <div className="flex-1 overflow-y-auto space-y-1">
              {filteredTokens.map((token) => (
                <button
                  key={token.id}
                  onClick={() => handleSelectToken(token.id)}
                  className="w-full flex items-center justify-between p-3 hover:bg-surface-hover rounded-xl transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    {token.icon === 'lucide' ? (
                      <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center">
                        <span className="text-white font-bold text-lg">฿</span>
                      </div>
                    ) : (
                      <img 
                        src={token.icon} 
                        alt={token.symbol}
                        className="w-10 h-10 rounded-full"
                      />
                    )}
                    <div className="text-left">
                      <div className="font-medium">{token.name}</div>
                      <div className="text-sm text-text-muted">{token.symbol}</div>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <div className="font-medium">{token.balance.toFixed(4)}</div>
                    <div className="text-xs text-text-muted bg-surface px-2 py-1 rounded-full">
                      {token.chain}
                    </div>
                  </div>
                </button>
              ))}
              
              {filteredTokens.length === 0 && (
                <div className="text-center py-8 text-text-muted">
                  No tokens found
                </div>
              )}
            </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};