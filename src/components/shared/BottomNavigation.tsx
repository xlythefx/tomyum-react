import { Wallet, Building2 } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MetalScanCircleButton } from '@/components/ui/metalScanCircle';

export const BottomNavigation = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;
  const walletActive = isActive('/dashboard');
  const bankActive = isActive('/bank');
  const scanActive = isActive('/scan-to-pay');

  const sideButtonClass = (active: boolean) =>
    `relative z-10 flex min-w-0 flex-1 flex-col items-center justify-center rounded-xl px-2 py-2 transition-colors duration-200 ${
      active ? 'bg-brand/10' : 'hover:bg-brand/5'
    }`;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-surface/95 shadow-[0_-8px_32px_rgba(0,0,0,0.12)] backdrop-blur-xl md:hidden dark:bg-bg/95 dark:shadow-[0_-8px_32px_rgba(0,0,0,0.35)]">
      <div className="relative mx-auto flex min-h-[5.25rem] max-w-lg items-end justify-between px-8 pb-[max(0.35rem,env(safe-area-inset-bottom,0px))] pt-1">
        <motion.button
          type="button"
          onClick={() => navigate('/dashboard')}
          className={sideButtonClass(walletActive)}
          whileTap={{ scale: 0.96 }}
        >
          <Wallet
            className={`mb-0.5 h-6 w-6 ${walletActive ? 'text-brand' : 'text-text-muted'}`}
          />
          <span
            className={`max-w-[4rem] truncate text-center text-[11px] font-medium ${
              walletActive ? 'text-brand' : 'text-text-muted'
            }`}
          >
            Wallet
          </span>
        </motion.button>

        <motion.button
          type="button"
          onClick={() => navigate('/bank')}
          className={sideButtonClass(bankActive)}
          whileTap={{ scale: 0.96 }}
        >
          <Building2
            className={`mb-0.5 h-6 w-6 ${bankActive ? 'text-brand' : 'text-text-muted'}`}
          />
          <span
            className={`max-w-[4rem] truncate text-center text-[11px] font-medium ${
              bankActive ? 'text-brand' : 'text-text-muted'
            }`}
          >
            Payout
          </span>
        </motion.button>

        <div className="absolute bottom-[max(0.35rem,env(safe-area-inset-bottom,0px))] left-1/2 z-20 flex -translate-x-1/2 flex-col items-center">
          <MetalScanCircleButton
            aria-label="Scan to pay"
            className="pointer-events-auto mb-1 h-[3.25rem] w-[3.25rem] -translate-y-4"
            active={scanActive}
            onClick={() => navigate('/scan-to-pay')}
          />
          <span
            className={`text-[11px] font-semibold leading-none ${
              scanActive ? 'text-brand' : 'text-text-muted'
            }`}
          >
            Scan
          </span>
        </div>
      </div>
    </div>
  );
};
