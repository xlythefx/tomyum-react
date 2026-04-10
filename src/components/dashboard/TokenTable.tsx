import { useState, useEffect } from 'react';
import { Search, ArrowUpDown } from 'lucide-react';
import { TokenRow } from './TokenRow';
import { Skeleton } from '@/components/ui/Skeleton';
import { useWalletStore } from '@/store/walletStore';
import { walletAPI } from '@/lib/api';
import { motion } from 'framer-motion';

export const TokenTable = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'value' | 'name' | 'change'>('value');
  const { tokens, setWalletData, isLoading, setLoading } = useWalletStore();
  
  useEffect(() => {
    fetchBalances();
  }, []);
  
  const fetchBalances = async () => {
    setLoading(true);
    try {
      const data = await walletAPI.getBalances();
      setWalletData(data);
    } catch (error) {
      console.error('Failed to fetch balances:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const filteredTokens = tokens.filter(token =>
    token.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    token.symbol.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  const sortedTokens = [...filteredTokens].sort((a, b) => {
    switch (sortBy) {
      case 'value':
        return b.value - a.value;
      case 'name':
        return a.name.localeCompare(b.name);
      case 'change':
        return b.change24h - a.change24h;
      default:
        return 0;
    }
  });
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.1 }}
      className="bg-surface rounded-2xl p-6 border border-border/50"
    >
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-semibold">Your Assets</h3>
        
        <div className="flex items-center gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tokens..."
              className="pl-10 pr-4 py-2 bg-bg border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/50 focus:border-brand transition-all text-sm"
            />
          </div>
          
          {/* Sort */}
          <button
            onClick={() => {
              const options: ('value' | 'name' | 'change')[] = ['value', 'name', 'change'];
              const currentIndex = options.indexOf(sortBy);
              setSortBy(options[(currentIndex + 1) % options.length]);
            }}
            className="flex items-center gap-2 px-3 py-2 bg-bg border border-border rounded-lg hover:bg-surface-hover transition-colors text-sm"
          >
            <ArrowUpDown className="w-4 h-4" />
            <span>Sort by {sortBy}</span>
          </button>
        </div>
      </div>
      
      {/* Token List */}
      <div className="space-y-2">
        {isLoading ? (
          // Skeleton loading
          <>
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Skeleton className="w-10 h-10 rounded-full" />
                    <div>
                      <Skeleton className="w-24 h-4 mb-1" />
                      <Skeleton className="w-16 h-3" />
                    </div>
                  </div>
                  <div>
                    <Skeleton className="w-20 h-4 mb-1" />
                    <Skeleton className="w-16 h-3" />
                  </div>
                </div>
              </div>
            ))}
          </>
        ) : sortedTokens.length > 0 ? (
          sortedTokens.map((token) => (
            <TokenRow key={token.id} token={token} />
          ))
        ) : (
          <div className="text-center py-12 text-text-muted">
            <p>No tokens found</p>
          </div>
        )}
      </div>
    </motion.div>
  );
};