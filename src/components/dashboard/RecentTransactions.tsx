import { motion } from 'framer-motion';
import { ArrowUpRight, ArrowDownLeft, RefreshCw, Clock } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ledgerEntryAPI } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { cn } from '@/lib/utils';

const cardShell =
  'rounded-2xl border border-border bg-surface p-6 lg:p-8 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.08)] dark:shadow-[0_8px_40px_-12px_rgba(0,0,0,0.65)]';

interface Transaction {
  id: number;
  type: 'CREDIT' | 'DEBIT' | 'CREDIT_HOLD' | 'DEBIT_HOLD' | 'REVERSAL';
  amount_thb: string;
  amount_crypto?: string;
  crypto_asset?: string;
  ref_id: string;
  status: 'completed' | 'pending' | 'failed';
  notes?: string;
  created_at: string;
  user: {
    uni_id: string;
    name: string;
    email: string;
  };
}

function transactionTitle(tx: Transaction) {
  if (tx.type === 'CREDIT' || tx.type === 'CREDIT_HOLD') return tx.notes || 'Deposit';
  if (tx.type === 'DEBIT' || tx.type === 'DEBIT_HOLD') return tx.notes || 'Withdraw';
  return 'Reversal';
}

function transactionSubtitle(tx: Transaction): string | null {
  if (tx.crypto_asset) {
    const amt = tx.amount_crypto ?? '—';
    return `${tx.crypto_asset} · ${amt}`;
  }
  const ref = tx.ref_id?.trim();
  if (ref && ref !== 'null') return ref;
  return null;
}

function statusBadgeClass(status: Transaction['status']) {
  switch (status) {
    case 'completed':
      return 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400';
    case 'pending':
      return 'bg-amber-500/12 text-amber-700 dark:text-amber-400';
    case 'failed':
      return 'bg-red-500/12 text-red-600 dark:text-red-400';
    default:
      return 'bg-border text-text-muted';
  }
}

function amountClass(tx: Transaction) {
  if (tx.status === 'pending') {
    return 'text-amber-600 dark:text-amber-400';
  }
  if (tx.status === 'failed') {
    return 'text-red-500 dark:text-red-400';
  }
  if (tx.type === 'CREDIT' || tx.type === 'CREDIT_HOLD') {
    return 'text-emerald-600 dark:text-emerald-400';
  }
  if (tx.type === 'DEBIT' || tx.type === 'DEBIT_HOLD') {
    return 'text-text';
  }
  return 'text-amber-600 dark:text-amber-400';
}

export const RecentTransactions = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchTransactions = async () => {
      if (!user?.uni_id) return;

      try {
        setIsLoading(true);
        const response = await ledgerEntryAPI.getEntries();
        if (response.success && response.data?.data) {
          setTransactions(response.data.data.slice(0, 5));
        }
      } catch (error) {
        console.error('Failed to fetch transactions:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchTransactions();
  }, [user?.uni_id]);

  const getIcon = (type: string) => {
    switch (type) {
      case 'CREDIT':
      case 'CREDIT_HOLD':
        return <ArrowDownLeft className="h-5 w-5" aria-hidden />;
      case 'DEBIT':
      case 'DEBIT_HOLD':
        return <ArrowUpRight className="h-5 w-5" aria-hidden />;
      case 'REVERSAL':
        return <RefreshCw className="h-5 w-5" aria-hidden />;
      default:
        return <Clock className="h-5 w-5" aria-hidden />;
    }
  };

  const formatAmount = (amount: string) => {
    return new Intl.NumberFormat('th-TH', {
      style: 'currency',
      currency: 'THB',
    }).format(parseFloat(amount));
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.1 }}
      className={cardShell}
    >
      <div className="mb-5 flex items-center justify-between gap-3">
        <h3 className="text-lg font-semibold tracking-tight text-text">Recent Transactions</h3>
        <button
          type="button"
          onClick={() => navigate('/ledger-entries')}
          className="shrink-0 text-sm font-medium text-brand transition-colors hover:text-brand-hover"
        >
          View all
        </button>
      </div>

      {isLoading ? (
        <div className="space-y-0 divide-y divide-border">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse py-4 first:pt-0">
              <div className="flex gap-3">
                <div className="h-11 w-11 shrink-0 rounded-full bg-border" />
                <div className="min-w-0 flex-1 space-y-2 pt-0.5">
                  <div className="h-4 w-2/3 max-w-xs rounded bg-border" />
                  <div className="h-3 w-24 rounded bg-border" />
                </div>
                <div className="shrink-0 space-y-2 text-right">
                  <div className="ml-auto h-4 w-16 rounded bg-border" />
                  <div className="ml-auto h-3 w-12 rounded bg-border" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : transactions.length === 0 ? (
        <div className="py-12 text-center">
          <Clock className="mx-auto mb-3 h-11 w-11 text-text-muted opacity-80" />
          <p className="text-sm text-text-muted">No transactions yet</p>
        </div>
      ) : (
        <ul className="m-0 list-none space-y-0 divide-y divide-border p-0" role="list">
          {transactions.map((tx) => {
            const title = transactionTitle(tx);
            const subtitle = transactionSubtitle(tx);
            return (
              <motion.li
                key={tx.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="py-4 first:pt-0 last:pb-0"
              >
                <div className="flex gap-3 sm:gap-4">
                  <div
                    className={cn(
                      'flex h-11 w-11 shrink-0 items-center justify-center rounded-full',
                      tx.type === 'CREDIT' || tx.type === 'CREDIT_HOLD'
                        ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                        : tx.type === 'DEBIT' || tx.type === 'DEBIT_HOLD'
                          ? 'bg-brand/12 text-brand'
                          : 'bg-amber-500/12 text-amber-600 dark:text-amber-400'
                    )}
                  >
                    {getIcon(tx.type)}
                  </div>

                  <div className="min-w-0 flex-1 space-y-2">
                    <p className="text-sm font-medium leading-snug text-text">{title}</p>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
                      <span
                        className={cn(
                          'inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide',
                          statusBadgeClass(tx.status)
                        )}
                      >
                        {tx.status}
                      </span>
                      {subtitle ? (
                        <span className="text-xs text-text-muted">{subtitle}</span>
                      ) : null}
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className={cn('text-sm font-semibold tabular-nums tracking-tight', amountClass(tx))}>
                      {tx.type === 'CREDIT' || tx.type === 'CREDIT_HOLD' ? '+' : '-'}
                      {formatAmount(tx.amount_thb)}
                    </p>
                    <p className="mt-1 text-xs text-text-muted tabular-nums">{formatTime(tx.created_at)}</p>
                  </div>
                </div>
              </motion.li>
            );
          })}
        </ul>
      )}
    </motion.div>
  );
};
