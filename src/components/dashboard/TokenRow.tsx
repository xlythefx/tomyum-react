import { MoreVertical, Send, Download, TrendingUp, TrendingDown } from 'lucide-react';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface TokenRowProps {
  token: {
    id: string;
    name: string;
    symbol: string;
    balance: number;
    value: number;
    price: number;
    change24h: number;
    icon: string;
  };
}

export const TokenRow = ({ token }: TokenRowProps) => {
  const [showActions, setShowActions] = useState(false);
  
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('th-TH', {
      style: 'currency',
      currency: 'THB',
    }).format(value);
  };
  
  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className="group hover:bg-surface/50 p-4 rounded-xl transition-colors relative"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {/* Token Icon */}
          {token.icon.startsWith('http') ? (
            <img 
              src={token.icon} 
              alt={token.symbol} 
              className="w-10 h-10 rounded-full object-contain bg-surface"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
                e.currentTarget.nextElementSibling?.classList.remove('hidden');
              }}
            />
          ) : (
            <div className="w-10 h-10 bg-brand/10 rounded-full flex items-center justify-center text-xl font-bold">
              {token.icon}
            </div>
          )}
          <div className="w-10 h-10 bg-brand/10 rounded-full hidden items-center justify-center text-sm font-bold">
            {token.symbol.substring(0, 2)}
          </div>
          
          {/* Token Info */}
          <div>
            <div className="font-medium">{token.name}</div>
            <div className="text-sm text-text-muted">{token.symbol}</div>
          </div>
        </div>
        
        {/* Balance & Value */}
        <div className="flex items-center gap-6">
          <div className="text-right">
            <div className="font-medium">{token.balance.toFixed(4)}</div>
            <div className="text-sm text-text-muted">{formatCurrency(token.value)}</div>
          </div>
          
          {/* Price Change */}
          <div className="flex items-center gap-1">
            {token.change24h >= 0 ? (
              <TrendingUp className="w-4 h-4 text-accent" />
            ) : (
              <TrendingDown className="w-4 h-4 text-error" />
            )}
            <span className={`text-sm font-medium ${token.change24h >= 0 ? 'text-accent' : 'text-error'}`}>
              {token.change24h >= 0 ? '+' : ''}{token.change24h.toFixed(2)}%
            </span>
          </div>
          
          {/* Actions Menu */}
          <div className="relative">
            <button
              onClick={() => setShowActions(!showActions)}
              className="p-2 hover:bg-surface rounded-lg transition-colors"
            >
              <MoreVertical className="w-4 h-4 text-text-muted" />
            </button>
            
            <AnimatePresence>
              {showActions && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="absolute right-0 top-10 bg-surface border border-border rounded-xl shadow-lg p-1 z-10 min-w-[140px]"
                >
                  <button className="w-full flex items-center gap-2 px-3 py-2 hover:bg-surface-hover rounded-lg transition-colors">
                    <Send className="w-4 h-4" />
                    <span className="text-sm">Send</span>
                  </button>
                  <button className="w-full flex items-center gap-2 px-3 py-2 hover:bg-surface-hover rounded-lg transition-colors">
                    <Download className="w-4 h-4" />
                    <span className="text-sm">Receive</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </motion.div>
  );
};