import { useState, useEffect } from 'react';
import { RefreshCw, ChevronDown, Loader2, ArrowDownUp } from 'lucide-react';
import { motion } from 'framer-motion';
import { useSwapStore } from '@/store/swapStore';
import { swapAPI } from '@/lib/api';
import { TokenSelectModal } from './TokenSelectModal';
import { SlippageMenu } from './SlippageMenu';
import { QuoteDetails } from './QuoteDetails';

export const SwapForm = () => {
  const [isFromModalOpen, setIsFromModalOpen] = useState(false);
  const [isToModalOpen, setIsToModalOpen] = useState(false);
  const [isSwapping, setIsSwapping] = useState(false);
  
  const {
    fromToken,
    toToken,
    fromAmount,
    toAmount,
    quote,
    setFromAmount,
    setToAmount,
    setQuote,
    flipTokens,
    isLoading,
    setLoading,
  } = useSwapStore();
  
  useEffect(() => {
    if (fromToken && toToken && fromAmount && parseFloat(fromAmount) > 0) {
      fetchQuote();
    }
  }, [fromToken, toToken, fromAmount]);
  
  const fetchQuote = async () => {
    setLoading(true);
    try {
      const data = await swapAPI.getQuote(fromToken!, toToken!, parseFloat(fromAmount));
      setQuote(data);
      setToAmount(data.toAmount.toString());
    } catch (error) {
      console.error('Failed to fetch quote:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const handleSwap = async () => {
    if (!quote) return;
    
    setIsSwapping(true);
    try {
      const result = await swapAPI.submitSwap(quote);
      console.log('Swap submitted:', result);
      // Show success toast/notification
      // Reset form
      setFromAmount('');
      setToAmount('');
      setQuote(null);
    } catch (error) {
      console.error('Swap failed:', error);
    } finally {
      setIsSwapping(false);
    }
  };
  
  const handleFlip = () => {
    flipTokens();
    if (fromAmount) {
      fetchQuote();
    }
  };
  
  return (
    <div className="bg-surface rounded-2xl p-6 border border-border/50 max-w-md mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Swap</h2>
        <SlippageMenu />
      </div>
      
      {/* From Token */}
      <div className="space-y-4">
        <div>
          <label className="text-sm text-text-muted mb-2 block">You sell</label>
          <div className="bg-bg rounded-xl p-4 border border-border">
            <div className="flex items-center justify-between">
              <button
                onClick={() => setIsFromModalOpen(true)}
                className="flex items-center gap-2 hover:opacity-80 transition-opacity min-w-[140px]"
              >
                {fromToken ? (
                  <>
                    {fromToken === 'THB' ? (
                      <span className="text-xl">฿</span>
                    ) : (
                      <div className="w-6 h-6 bg-brand/20 rounded-full flex items-center justify-center text-xs font-bold">
                        {fromToken.charAt(0)}
                      </div>
                    )}
                    <span className="font-medium text-lg">{fromToken}</span>
                    <ChevronDown className="w-4 h-4 text-text-muted ml-1" />
                  </>
                ) : (
                  <>
                    <span className="text-text-muted">Select</span>
                    <span className="text-text-muted">token</span>
                  </>
                )}
              </button>
              
              <input
                type="number"
                value={fromAmount}
                onChange={(e) => setFromAmount(e.target.value)}
                placeholder="0"
                className="text-2xl font-semibold bg-transparent text-right focus:outline-none w-full max-w-[200px]"
              />
            </div>
            
            {fromToken && (
              <div className="flex items-center justify-between text-sm text-text-muted mt-3">
                <span>Balance: 45.678</span>
                <button className="text-accent hover:text-accent-hover transition-colors font-medium">
                  Max
                </button>
              </div>
            )}
          </div>
        </div>
        
        {/* Flip Button */}
        <div className="relative flex justify-center">
          <button
            onClick={handleFlip}
            className="w-10 h-10 bg-surface hover:bg-surface-hover border border-border rounded-xl flex items-center justify-center transition-all hover:rotate-180 z-10"
          >
            <ArrowDownUp className="w-5 h-5" />
          </button>
        </div>
        
        {/* To Token */}
        <div>
          <label className="text-sm text-text-muted mb-2 block">You buy</label>
          <div className="bg-bg rounded-xl p-4 border border-border">
            <div className="flex items-center justify-between">
              <button
                onClick={() => setIsToModalOpen(true)}
                className="flex items-center gap-2 hover:opacity-80 transition-opacity min-w-[140px]"
              >
                {toToken ? (
                  <>
                    {toToken === 'THB' ? (
                      <span className="text-xl">฿</span>
                    ) : (
                      <div className="w-6 h-6 bg-accent/20 rounded-full flex items-center justify-center text-xs font-bold">
                        {toToken.charAt(0)}
                      </div>
                    )}
                    <span className="font-medium text-lg">{toToken}</span>
                    <ChevronDown className="w-4 h-4 text-text-muted ml-1" />
                  </>
                ) : (
                  <>
                    <span className="text-text-muted">Select</span>
                    <span className="text-text-muted">token</span>
                  </>
                )}
              </button>
              
              <input
                type="number"
                value={toAmount}
                onChange={(e) => setToAmount(e.target.value)}
                placeholder="0"
                className="text-2xl font-semibold bg-transparent text-right focus:outline-none w-full max-w-[200px]"
                readOnly
              />
            </div>
            
            {toToken && (
              <div className="text-sm text-text-muted mt-3">
                Balance: 178,974.65
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* Quote Details */}
      {quote && <QuoteDetails quote={quote} />}
      
      {/* Smart Router Info */}
      <div className="mt-4 p-3 bg-bg rounded-lg border border-brand/20">
        <div className="flex items-start gap-2">
          <RefreshCw className="w-4 h-4 text-brand mt-0.5" />
          <p className="text-xs text-text-muted">
            Smart order router is utilized to optimize routing within TomYum DEX,
            which can potentially provide better swap ratios. For more details,
            please refer to{' '}
            <button className="text-brand hover:text-brand-hover transition-colors">
              this documentation
            </button>
            .
          </p>
        </div>
      </div>
      
      {/* Swap Button */}
      <button
        onClick={handleSwap}
        disabled={!fromToken || !toToken || !fromAmount || parseFloat(fromAmount) <= 0 || isSwapping}
        className="w-full mt-6 py-4 px-4 bg-accent hover:bg-accent-hover text-surface font-semibold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg"
      >
        {isSwapping ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Swapping...
          </>
        ) : isLoading ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Fetching Quote...
          </>
        ) : (
          'Swap'
        )}
      </button>
      
      {/* Token Select Modals */}
      <TokenSelectModal
        isOpen={isFromModalOpen}
        onClose={() => setIsFromModalOpen(false)}
        type="from"
      />
      <TokenSelectModal
        isOpen={isToModalOpen}
        onClose={() => setIsToModalOpen(false)}
        type="to"
      />
    </div>
  );
};