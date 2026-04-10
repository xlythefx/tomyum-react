import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Ban, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';

/**
 * Shown when system_settings.withdrawals_enabled is 0.
 */
const WithdrawalsSuspended = () => {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background via-background to-surface p-4">
      <motion.div
        className="w-full max-w-md rounded-2xl border border-surface-light/10 bg-surface/90 p-8 text-center shadow-2xl backdrop-blur-xl"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
      >
        <motion.div
          className="mb-6 flex justify-center"
          initial={{ scale: 0.9 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 200 }}
        >
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-amber-500 to-orange-600 shadow-lg">
            <Ban className="h-10 w-10 text-white" aria-hidden />
          </div>
        </motion.div>

        <h1 className="mb-3 bg-gradient-to-r from-amber-500 to-orange-600 bg-clip-text text-2xl font-bold text-transparent">
          Withdrawals temporarily suspended
        </h1>
        <p className="mb-8 leading-relaxed text-text-muted">
          Thai Baht withdrawals are turned off while we adjust something on our side. Your balance is safe — try again
          later or contact support if this persists.
        </p>

        <Button asChild className="w-full gap-2" size="lg">
          <Link to="/dashboard">
            <Home className="h-4 w-4" />
            Back to wallet
          </Link>
        </Button>
      </motion.div>
    </div>
  );
};

export default WithdrawalsSuspended;
