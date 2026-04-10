import { ChevronRight, Info } from 'lucide-react';
import { motion } from 'framer-motion';

interface QuoteDetailsProps {
  quote: {
    fromToken: string;
    toToken: string;
    fromAmount: number;
    toAmount: number;
    price: number;
    priceImpact: number;
    fee: number;
    route: string[];
    estimatedTime: number;
  };
}

export const QuoteDetails = ({ quote }: QuoteDetailsProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      className="mt-4 p-4 bg-bg rounded-xl border border-border space-y-3"
    >
      {/* Route */}
      <div className="flex items-center justify-between">
        <span className="text-sm text-text-muted">Route</span>
        <div className="flex items-center gap-1">
          {quote.route.map((token, index) => (
            <div key={index} className="flex items-center gap-1">
              <span className="text-sm font-medium">{token}</span>
              {index < quote.route.length - 1 && (
                <ChevronRight className="w-3 h-3 text-text-muted" />
              )}
            </div>
          ))}
        </div>
      </div>
      
      {/* Price */}
      <div className="flex items-center justify-between">
        <span className="text-sm text-text-muted">Price</span>
        <span className="text-sm font-medium">
          1 {quote.fromToken} = {quote.price.toFixed(2)} {quote.toToken}
        </span>
      </div>
      
      {/* Price Impact */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <span className="text-sm text-text-muted">Price Impact</span>
          <Info className="w-3 h-3 text-text-muted" />
        </div>
        <span className={`text-sm font-medium ${
          quote.priceImpact > 3 ? 'text-error' : 
          quote.priceImpact > 1 ? 'text-warning' : 'text-success'
        }`}>
          {quote.priceImpact.toFixed(2)}%
        </span>
      </div>
      
      {/* Network Fee */}
      <div className="flex items-center justify-between">
        <span className="text-sm text-text-muted">Network Fee</span>
        <span className="text-sm font-medium">{quote.fee} SOL</span>
      </div>
      
      {/* Estimated Time */}
      <div className="flex items-center justify-between">
        <span className="text-sm text-text-muted">Estimated Time</span>
        <span className="text-sm font-medium">~{quote.estimatedTime}s</span>
      </div>
    </motion.div>
  );
};