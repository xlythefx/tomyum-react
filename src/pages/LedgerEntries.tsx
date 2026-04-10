import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  ArrowDownLeft,
  RefreshCw,
  Clock,
  ArrowLeft,
  Search,
  Copy,
  Check,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AuthGuard } from '@/components/guards/AuthGuard';
import { ledgerEntryAPI } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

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

/** Shorten long refs for display; full value in tooltip / copy. */
function truncateRefDisplay(ref: string, maxLen = 36): string {
  if (ref.length <= maxLen) return ref;
  const head = Math.floor(maxLen * 0.55);
  const tail = Math.floor(maxLen * 0.28);
  return `${ref.slice(0, head)}…${ref.slice(-tail)}`;
}

const LedgerEntriesContent = () => {
  const { user } = useAuthStore();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [copiedId, setCopiedId] = useState<number | null>(null);

  useEffect(() => {
    const fetchTransactions = async () => {
      if (!user?.uni_id) return;
      
      try {
        setIsLoading(true);
        const response = await ledgerEntryAPI.getEntries();
        if (response.success && response.data?.data) {
          setTransactions(response.data.data);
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
        return <ArrowDownLeft className="w-5 h-5" />;
      case 'DEBIT':
      case 'DEBIT_HOLD':
        return <ArrowUpRight className="w-5 h-5" />;
      case 'REVERSAL':
        return <RefreshCw className="w-5 h-5" />;
      default:
        return <Clock className="w-5 h-5" />;
    }
  };

  const formatAmount = (amount: string) => {
    return new Intl.NumberFormat('th-TH', {
      style: 'currency',
      currency: 'THB',
    }).format(parseFloat(amount));
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'text-green-500';
      case 'pending':
        return 'text-yellow-500';
      case 'failed':
        return 'text-red-500';
      default:
        return 'text-text-muted';
    }
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const copyToClipboard = async (text: string, txId: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(txId);
      toast({ title: 'Copied', description: 'Reference copied to clipboard.' });
      window.setTimeout(() => setCopiedId((id) => (id === txId ? null : id)), 2000);
    } catch {
      toast({ title: 'Copy failed', description: 'Could not copy to clipboard.', variant: 'destructive' });
    }
  };

  const filteredTransactions = transactions.filter((tx) => {
    const matchesSearch = 
      tx.ref_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tx.notes?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tx.crypto_asset?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || tx.status === statusFilter;
    const matchesType = typeFilter === 'all' || tx.type === typeFilter;
    
    return matchesSearch && matchesStatus && matchesType;
  });

  const { totalReceived, totalWithdrawn } = useMemo(() => {
    let received = 0;
    let withdrawn = 0;
    for (const tx of transactions) {
      if (tx.status !== 'completed') continue;
      const n = parseFloat(tx.amount_thb);
      if (!Number.isFinite(n)) continue;
      if (tx.type === 'CREDIT' || tx.type === 'CREDIT_HOLD') received += n;
      else if (tx.type === 'DEBIT' || tx.type === 'DEBIT_HOLD') withdrawn += n;
    }
    return { totalReceived: received, totalWithdrawn: withdrawn };
  }, [transactions]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-bg">
        {/* Header */}
        <header className="sticky top-0 z-10 bg-surface/80 backdrop-blur-lg border-b border-border pt-[env(safe-area-inset-top,0px)]">
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="container mx-auto px-4 py-4 flex items-center justify-between"
          >
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate('/dashboard')}
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <h1 className="text-xl font-bold">All Transactions</h1>
            </div>
          </motion.div>
        </header>
        <div className="container mx-auto px-4 py-8 max-w-6xl w-full">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="space-y-6"
        >
          <div className="animate-pulse">
            <div className="h-8 bg-surface rounded mb-6" />
            <div className="space-y-4">
              {[...Array(10)].map((_, index) => (
                <div key={index} className="flex items-center justify-between p-4 bg-surface rounded-xl">
                  <div className="flex items-center gap-4 flex-1">
                    <div className="w-12 h-12 bg-surface-light rounded-full" />
                    <div className="flex-1">
                      <div className="h-4 bg-surface-light rounded w-1/4 mb-2" />
                      <div className="h-3 bg-surface-light rounded w-1/3" />
                    </div>
                  </div>
                  <div className="h-4 bg-surface-light rounded w-20" />
                </div>
              ))}
            </div>
          </div>
        </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-surface/80 backdrop-blur-lg border-b border-border pt-[env(safe-area-inset-top,0px)]">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="container mx-auto px-4 py-4 flex items-center justify-between"
        >
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/dashboard')}
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="text-xl font-bold">All Transactions</h1>
          </div>
        </motion.div>
      </header>

      <div className="container mx-auto px-4 py-8 max-w-6xl w-full">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="space-y-6"
      >
        {/* Intro */}
        <div>
          <h2 className="text-xl font-bold text-text sm:text-2xl">Transaction History</h2>
          <p className="mt-1 text-sm text-text-muted sm:text-base">
            View and manage your complete transaction history
          </p>
          <p className="mt-1 text-xs text-text-muted/90">{transactions.length} transactions on record</p>
        </div>

        {/* Summary stats — completed credits / debits */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
          <div className="rounded-2xl border border-green-500/20 bg-green-500/[0.07] px-4 py-4 dark:bg-green-500/10">
            <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
              <ArrowDownLeft className="h-5 w-5 shrink-0" />
              <span className="text-xs font-semibold uppercase tracking-wide">Total received</span>
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-text sm:text-3xl">
              {formatAmount(String(totalReceived))}
            </p>
            <p className="mt-1 text-[11px] text-text-muted">Completed credits</p>
          </div>
          <div className="rounded-2xl border border-red-500/20 bg-red-500/[0.06] px-4 py-4 dark:bg-red-500/10">
            <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
              <ArrowUpRight className="h-5 w-5 shrink-0" />
              <span className="text-xs font-semibold uppercase tracking-wide">Total withdrawn</span>
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-text sm:text-3xl">
              {formatAmount(String(totalWithdrawn))}
            </p>
            <p className="mt-1 text-[11px] text-text-muted">Completed debits</p>
          </div>
        </div>

        {/* Filters — stack on narrow screens */}
        <div className="rounded-xl border border-border/50 bg-surface p-4 sm:p-6">
          <div className="flex flex-col gap-4 md:flex-row md:flex-wrap md:items-end">
            <div className="min-w-0 flex-1 md:min-w-[240px]">
              <label className="mb-2 block text-sm font-medium">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                <Input
                  placeholder="Reference, notes, or asset…"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:min-w-0 md:flex md:gap-4">
              <div className="min-w-0 md:w-[140px]">
                <label className="mb-2 block text-sm font-medium">Status</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-10 w-full rounded-md border border-border bg-surface px-2 text-sm"
                >
                  <option value="all">All Status</option>
                  <option value="completed">Completed</option>
                  <option value="pending">Pending</option>
                  <option value="failed">Failed</option>
                </select>
              </div>
              <div className="min-w-0 md:w-[140px]">
                <label className="mb-2 block text-sm font-medium">Type</label>
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="h-10 w-full rounded-md border border-border bg-surface px-2 text-sm"
                >
                  <option value="all">All Types</option>
                  <option value="CREDIT">Credit</option>
                  <option value="DEBIT">Debit</option>
                  <option value="CREDIT_HOLD">Credit Hold</option>
                  <option value="DEBIT_HOLD">Debit Hold</option>
                  <option value="REVERSAL">Reversal</option>
                </select>
              </div>
            </div>
            <Button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setStatusFilter('all');
                setTypeFilter('all');
              }}
              variant="outline"
              className="h-10 w-full shrink-0 md:w-auto"
            >
              Clear Filters
            </Button>
          </div>
        </div>

        {/* Transactions — card list, mobile-first layout */}
        <div>
          {filteredTransactions.length === 0 ? (
            <div className="rounded-xl border border-border/50 bg-surface py-12 text-center">
              <Clock className="mx-auto mb-4 h-12 w-12 text-text-muted" />
              <h3 className="mb-2 text-lg font-semibold">No transactions found</h3>
              <p className="px-4 text-sm text-text-muted">
                {searchTerm || statusFilter !== 'all' || typeFilter !== 'all'
                  ? 'Try adjusting your filters to see more results'
                  : 'Start with a deposit to see your transaction history'}
              </p>
            </div>
          ) : (
            <ul className="space-y-3 sm:space-y-4">
              {filteredTransactions.map((tx, index) => {
                const noteText =
                  tx.type === 'CREDIT' || tx.type === 'CREDIT_HOLD'
                    ? tx.notes || 'Deposit'
                    : tx.type === 'DEBIT' || tx.type === 'DEBIT_HOLD'
                      ? tx.notes || 'Withdrawal'
                      : 'Reversal';
                const amountPositive = tx.type === 'CREDIT' || tx.type === 'CREDIT_HOLD';
                const amountColor =
                  tx.type === 'CREDIT' || tx.type === 'CREDIT_HOLD'
                    ? 'text-green-500'
                    : tx.type === 'DEBIT' || tx.type === 'DEBIT_HOLD'
                      ? 'text-red-500'
                      : 'text-yellow-500';
                const iconBg =
                  tx.type === 'CREDIT' || tx.type === 'CREDIT_HOLD'
                    ? 'bg-green-500/10 text-green-500'
                    : tx.type === 'DEBIT' || tx.type === 'DEBIT_HOLD'
                      ? 'bg-red-500/10 text-red-500'
                      : 'bg-yellow-500/10 text-yellow-500';

                return (
                  <motion.li
                    key={tx.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: index * 0.04 }}
                    className="list-none"
                  >
                    <div
                      className={cn(
                        'rounded-2xl border border-border/60 bg-surface p-4 shadow-sm transition-colors',
                        'sm:p-5',
                        'hover:border-border hover:bg-bg/30',
                      )}
                    >
                      {/* Mobile: amount row on top for scanability */}
                      <div className="mb-3 flex items-start justify-between gap-3 sm:mb-0 sm:hidden">
                        <div
                          className={cn(
                            'flex h-11 w-11 shrink-0 items-center justify-center rounded-full',
                            iconBg,
                          )}
                        >
                          {getIcon(tx.type)}
                        </div>
                        <div className="min-w-0 flex-1 text-right">
                          <p className={cn('text-xl font-bold tabular-nums leading-tight', amountColor)}>
                            {amountPositive ? '+' : '-'}
                            {formatAmount(tx.amount_thb)}
                          </p>
                          <p className="mt-0.5 text-[11px] text-text-muted">#{tx.id}</p>
                        </div>
                      </div>

                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
                        <div
                          className={cn(
                            'hidden h-12 w-12 shrink-0 items-center justify-center rounded-full sm:flex',
                            iconBg,
                          )}
                        >
                          {getIcon(tx.type)}
                        </div>

                        <div className="min-w-0 flex-1 space-y-2.5">
                          <p
                            className="text-sm font-semibold leading-snug text-text break-words sm:text-[15px]"
                            title={noteText}
                          >
                            {noteText}
                          </p>
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={cn(
                                'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide',
                                getStatusColor(tx.status),
                                'bg-bg ring-1 ring-border/60',
                              )}
                            >
                              {tx.status}
                            </span>
                            <span className="inline-flex items-center rounded-full bg-blue-500/12 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-blue-500 ring-1 ring-blue-500/25">
                              {tx.type}
                            </span>
                          </div>
                          {tx.crypto_asset && (
                            <p className="text-xs text-text-muted">
                              <span className="font-medium text-text/80">Asset:</span> {tx.crypto_asset}{' '}
                              {tx.amount_crypto != null && (
                                <span className="tabular-nums">({tx.amount_crypto})</span>
                              )}
                            </p>
                          )}
                          <div className="flex flex-col gap-2 border-t border-border/40 pt-2.5 text-xs text-text-muted sm:pt-2">
                            <div className="flex min-w-0 items-start gap-2">
                              <span className="shrink-0 pt-0.5 font-medium text-text/70">Ref</span>
                              <div className="flex min-w-0 flex-1 items-center gap-1.5">
                                <code
                                  className="block min-w-0 flex-1 break-all font-mono text-[11px] leading-relaxed text-text/90 sm:text-xs"
                                  title={tx.ref_id}
                                >
                                  {truncateRefDisplay(tx.ref_id)}
                                </code>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 shrink-0"
                                  onClick={() => copyToClipboard(tx.ref_id, tx.id)}
                                  aria-label="Copy reference"
                                >
                                  {copiedId === tx.id ? (
                                    <Check className="h-4 w-4 text-green-500" />
                                  ) : (
                                    <Copy className="h-4 w-4" />
                                  )}
                                </Button>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 text-[11px] sm:text-xs">
                              <Clock className="h-3.5 w-3.5 shrink-0 opacity-70" />
                              <span>{formatTime(tx.created_at)}</span>
                            </div>
                          </div>
                        </div>

                        <div className="hidden shrink-0 text-right sm:block sm:min-w-[7.5rem] sm:pl-2">
                          <p className={cn('text-xl font-bold tabular-nums', amountColor)}>
                            {amountPositive ? '+' : '-'}
                            {formatAmount(tx.amount_thb)}
                          </p>
                          <p className="mt-1 text-xs text-text-muted">Transaction #{tx.id}</p>
                        </div>
                      </div>
                    </div>
                  </motion.li>
                );
              })}
            </ul>
          )}
        </div>
        
        {/* Footer info */}
        {filteredTransactions.length > 0 && (
          <div className="text-center text-sm text-text-muted py-4">
            Showing {filteredTransactions.length} of {transactions.length} transactions
          </div>
        )}
      </motion.div>
      </div>
    </div>
  );
};

export const LedgerEntries = () => {
  return (
    <AuthGuard>
      <LedgerEntriesContent />
    </AuthGuard>
  );
};

export default LedgerEntries;
