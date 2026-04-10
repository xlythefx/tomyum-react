import { useState } from 'react';
import { Settings, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSwapStore } from '@/store/swapStore';

export const SlippageMenu = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [customSlippage, setCustomSlippage] = useState('');
  const { slippage, setSlippage } = useSwapStore();
  
  const presetValues = [0.1, 0.5, 1.0];
  
  const handlePresetClick = (value: number) => {
    setSlippage(value);
    setCustomSlippage('');
  };
  
  const handleCustomChange = (value: string) => {
    setCustomSlippage(value);
    const numValue = parseFloat(value);
    if (!isNaN(numValue) && numValue >= 0 && numValue <= 50) {
      setSlippage(numValue);
    }
  };
  
  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 bg-bg hover:bg-surface-hover border border-border rounded-lg transition-colors"
      >
        <Settings className="w-4 h-4" />
        <span className="text-sm">{slippage}%</span>
        <ChevronDown className="w-3 h-3" />
      </button>
      
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <div
              className="fixed inset-0 z-30"
              onClick={() => setIsOpen(false)}
            />
            
            {/* Menu */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="absolute right-0 top-12 bg-surface border border-border rounded-xl shadow-lg p-4 z-40 min-w-[240px]"
            >
              <div className="mb-3">
                <label className="text-sm font-medium mb-2 block">
                  Slippage Tolerance
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {presetValues.map((value) => (
                    <button
                      key={value}
                      onClick={() => handlePresetClick(value)}
                      className={`py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
                        slippage === value && !customSlippage
                          ? 'bg-brand text-white'
                          : 'bg-bg hover:bg-surface-hover'
                      }`}
                    >
                      {value}%
                    </button>
                  ))}
                  <div className="relative">
                    <input
                      type="number"
                      value={customSlippage}
                      onChange={(e) => handleCustomChange(e.target.value)}
                      placeholder="Custom"
                      className="w-full py-2 px-3 bg-bg border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand/50 focus:border-brand transition-all"
                      min="0"
                      max="50"
                      step="0.1"
                    />
                  </div>
                </div>
              </div>
              
              {slippage > 5 && (
                <div className="p-2 bg-warning/10 border border-warning/20 rounded-lg">
                  <p className="text-xs text-warning">
                    High slippage tolerance. Your transaction may be frontrun.
                  </p>
                </div>
              )}
              
              {slippage < 0.05 && (
                <div className="p-2 bg-error/10 border border-error/20 rounded-lg">
                  <p className="text-xs text-error">
                    Slippage too low. Transaction may fail.
                  </p>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};