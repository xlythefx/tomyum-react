import { useState, useEffect, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import {
  Search,
  Filter,
  Download,
  ChevronLeft,
  ChevronRight,
  Calendar,
  ArrowUpRight,
  ArrowDownLeft,
  TrendingUp,
  TrendingDown,
  DollarSign,
  AlertTriangle,
  CheckCircle,
  Clock,
  XCircle,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AdminGuard } from '@/components/guards/AdminGuard';
import { adminAPI } from '@/lib/adminAPI';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { Skeleton } from '@/components/ui/Skeleton';
import { cn } from '@/lib/utils';

function AdminStatCard({
  title,
  loading,
  valueAmount,
  valueClassName,
  icon,
  iconWrapperClassName,
  subtitle,
}: {
  title: string;
  loading: boolean;
  valueAmount: string;
  valueClassName: string;
  icon: ReactNode;
  iconWrapperClassName: string;
  subtitle: ReactNode;
}) {
  return (
    <Card className="rounded-xl border border-border/60 bg-gradient-to-br from-surface to-surface/90 shadow-sm ring-1 ring-border/40">
      <CardContent className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3 sm:gap-4">
          <div className="min-w-0 flex-1 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">{title}</p>
            {loading ? (
              <div className="space-y-2.5" aria-busy="true" aria-label={`Loading ${title}`}>
                <Skeleton className="h-9 w-[min(100%,12rem)] rounded-md" />
                <Skeleton className="h-3 w-24 rounded-md" />
              </div>
            ) : (
              <>
                <div className="flex min-h-[2.5rem] flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span
                    className={cn(
                      'max-w-full break-words text-2xl font-bold tabular-nums tracking-tight text-text',
                      valueClassName,
                    )}
                  >
                    {valueAmount}
                  </span>
                  <span
                    className={cn(
                      'shrink-0 text-sm font-semibold tabular-nums leading-none',
                      valueClassName,
                      'opacity-90',
                    )}
                  >
                    THB
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-text-muted">{subtitle}</p>
              </>
            )}
          </div>
          <div
            className={cn(
              'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl sm:h-12 sm:w-12',
              iconWrapperClassName,
            )}
          >
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

interface Transaction {
  id: number;
  user_id: string;
  user_email: string;
  user_name: string;
  type: string;
  amount_thb: string;
  amount_crypto: string;
  crypto_asset: string;
  ref_id: string;
  idempotency_key: string;
  status: string;
  notes: string;
  created_at: string;
  updated_at: string;
  is_credit: boolean;
  is_debit: boolean;
  affects_balance: boolean;
}

interface PaginationInfo {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number;
  to: number;
}

interface TransactionsResponse {
  success: boolean;
  data: {
    transactions: Transaction[];
    pagination: PaginationInfo;
    summary: {
      total_entries: number;
      completed_entries: number;
      pending_entries: number;
      failed_entries: number;
      total_thb: number;
      total_crypto: number;
    };
  };
}

interface StatisticsResponse {
  success: boolean;
  data: {
    total_transactions: number;
    completed_transactions: number;
    pending_transactions: number;
    failed_transactions: number;
    reversal_transactions: number;
    total_deposits_thb: string;
    total_deposits_crypto: string;
    total_deposit_count: number;
    avg_deposit_amount: string;
    recent_deposits_24h: string;
    total_withdrawals_thb: string;
    total_withdrawals_crypto: string;
    total_withdrawal_count: number;
    avg_withdrawal_amount: string;
    recent_withdrawals_24h: string;
    total_commission_thb: string;
    commission_rate: number;
    commission_percentage: string;
    current_holdings_thb: string;
    current_holdings_crypto: string;
    expected_holdings_thb: string;
    discrepancy_amount: string;
    discrepancy_amount_raw: number;
    has_discrepancy: boolean;
    discrepancy_status: string;
    discrepancy_type: string;
    actual_user_balances_thb: string;
    deposit_withdrawal_mismatch: boolean;
    suspicious_activity: boolean;
    unique_users: number;
    crypto_assets: string[];
    net_flow_thb: string;
    net_flow_crypto: string;
    raw: {
      total_deposits: number;
      total_withdrawals: number;
      current_holdings: number;
      total_commission: number;
      actual_user_balances: number;
      expected_holdings: number;
      discrepancy: number;
    };
  };
}

export default function Transactions() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo | null>(null);
  const [summary, setSummary] = useState<any>(null);
  const [statistics, setStatistics] = useState<StatisticsResponse['data'] | null>(null);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailTx, setDetailTx] = useState<Transaction | null>(null);
  const [isNarrowScreen, setIsNarrowScreen] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const update = () => setIsNarrowScreen(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Fetch transactions from API
  const fetchTransactions = async () => {
    try {
      setLoading(true);
      setError(null);

      const adminAuth = localStorage.getItem('adminAuth');
      if (!adminAuth) {
        navigate('/admin/login');
        return;
      }
      
      const data = await adminAPI.getTransactions({
        page: currentPage,
        per_page: 25,
        ...(searchTerm && { search: searchTerm }),
        ...(filterType !== 'all' && { type: filterType }),
        ...(filterStatus !== 'all' && { status: filterStatus }),
      });
      
      if (data.success) {
        setTransactions(data.data.transactions);
        setPagination(data.data.pagination);
        setSummary(data.data.summary);
      } else {
        throw new Error('Failed to load transactions');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      console.error('Error fetching transactions:', err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch statistics from API
  const fetchStatistics = async () => {
    try {
      setStatsLoading(true);

      const adminAuth = localStorage.getItem('adminAuth');
      if (!adminAuth) {
        navigate('/admin/login');
        return;
      }

      const data = await adminAPI.getTransactionsStatistics();
      
      if (data.success) {
        setStatistics(data.data);
      } else {
        throw new Error('Failed to load statistics');
      }
    } catch (err) {
      console.error('Error fetching statistics:', err);
    } finally {
      setStatsLoading(false);
    }
  };

  // Fetch data when component mounts or filters change
  useEffect(() => {
    fetchTransactions();
  }, [currentPage, searchTerm, filterType, filterStatus]);

  // Fetch statistics when component mounts
  useEffect(() => {
    fetchStatistics();
  }, []);

  // Debounced search
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (currentPage !== 1) {
        setCurrentPage(1);
      } else {
        fetchTransactions();
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchTerm]);

  const handleExport = async () => {
    try {
      const adminAuth = localStorage.getItem('adminAuth');
      if (!adminAuth) {
        navigate('/admin/login');
        return;
      }
      
      const data = await adminAPI.exportTransactions({
        ...(searchTerm && { search: searchTerm }),
        ...(filterType !== 'all' && { type: filterType }),
        ...(filterStatus !== 'all' && { status: filterStatus }),
      });
      
      if (data.success) {
        const csvContent = atob(data.data.csv_content);
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = data.data.filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      }
    } catch (err) {
      console.error('Export error:', err);
    }
  };

  const getTypeIcon = (type: string) => {
    switch(type) {
      case 'CREDIT':
      case 'CREDIT_HOLD': return <ArrowDownLeft className="w-4 h-4" />;
      case 'DEBIT':
      case 'DEBIT_HOLD': return <ArrowUpRight className="w-4 h-4" />;
      default: return null;
    }
  };

  const getTypeColor = (type: string) => {
    switch(type) {
      case 'CREDIT':
      case 'CREDIT_HOLD': return 'bg-green-500/10 text-green-500';
      case 'DEBIT':
      case 'DEBIT_HOLD': return 'bg-orange-500/10 text-orange-500';
      default: return 'bg-gray-500/10 text-gray-500';
    }
  };

  const openRowDetail = (tx: Transaction) => {
    if (!isNarrowScreen) return;
    setDetailTx(tx);
    setDetailOpen(true);
  };

  return (
    <AdminGuard>
      <AdminLayout
        title="Transactions"
        headerRight={
          <Button
            onClick={handleExport}
            className="bg-brand hover:bg-brand-hover text-white"
          >
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
        }
      >
            {/* Statistics Cards */}
            <div className="p-6 bg-surface border-b border-border/50">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
                <AdminStatCard
                  title="Total Deposits"
                  loading={statsLoading}
                  valueAmount={statistics?.total_deposits_thb || '0.00'}
                  valueClassName="text-green-500"
                  icon={<TrendingUp className="h-6 w-6" strokeWidth={2.25} />}
                  iconWrapperClassName="bg-green-500/15 text-green-500 ring-1 ring-green-500/25"
                  subtitle={<>{statistics?.total_deposit_count ?? 0} transactions</>}
                />

                <AdminStatCard
                  title="Total Withdrawals"
                  loading={statsLoading}
                  valueAmount={statistics?.total_withdrawals_thb || '0.00'}
                  valueClassName="text-orange-500"
                  icon={<TrendingDown className="h-6 w-6" strokeWidth={2.25} />}
                  iconWrapperClassName="bg-orange-500/15 text-orange-500 ring-1 ring-orange-500/25"
                  subtitle={<>{statistics?.total_withdrawal_count ?? 0} transactions</>}
                />

                <AdminStatCard
                  title="Current Holdings"
                  loading={statsLoading}
                  valueAmount={statistics?.current_holdings_thb || '0.00'}
                  valueClassName={
                    statistics?.raw?.current_holdings != null && statistics.raw.current_holdings < 0
                      ? 'text-red-500'
                      : 'text-blue-500'
                  }
                  icon={
                    <DollarSign
                      className={cn(
                        'h-6 w-6',
                        statistics?.raw?.current_holdings != null && statistics.raw.current_holdings < 0
                          ? 'text-red-500'
                          : 'text-blue-500',
                      )}
                      strokeWidth={2.25}
                    />
                  }
                  iconWrapperClassName={cn(
                    'ring-1',
                    statistics?.raw?.current_holdings != null && statistics.raw.current_holdings < 0
                      ? 'bg-red-500/15 text-red-500 ring-red-500/25'
                      : 'bg-blue-500/15 text-blue-500 ring-blue-500/25',
                  )}
                  subtitle={<>Net: {statistics?.net_flow_thb || '0.00'} THB</>}
                />

                <AdminStatCard
                  title="Commission Earnings"
                  loading={statsLoading}
                  valueAmount={statistics?.total_commission_thb || '0.00'}
                  valueClassName="text-purple-500"
                  icon={<DollarSign className="h-6 w-6" strokeWidth={2.25} />}
                  iconWrapperClassName="bg-purple-500/15 text-purple-500 ring-1 ring-purple-500/25"
                  subtitle={<>{statistics?.commission_percentage || '5%'} of withdrawals</>}
                />
              </div>

            {/* Discrepancy and Transaction Status Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-6">
              {/* Dedicated Discrepancy Card */}
              <div>
                <Card className={`border-2 ${
                  statistics?.has_discrepancy 
                    ? 'border-red-500/50 bg-red-500/5' 
                    : 'border-green-500/50 bg-green-500/5'
                }`}>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-3 mb-2">
                          {statistics?.has_discrepancy ? (
                            <AlertTriangle className="w-6 h-6 text-red-500" />
                          ) : (
                            <CheckCircle className="w-6 h-6 text-green-500" />
                          )}
                          <p className={`text-lg font-semibold ${
                            statistics?.has_discrepancy ? 'text-red-500' : 'text-green-500'
                          }`}>
                            {statistics?.has_discrepancy ? 'Discrepancy Detected' : 'No Discrepancy'}
                          </p>
                        </div>
                        <p className="text-sm text-text-muted mb-4">
                          Comparing expected holdings vs actual user balances
                        </p>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="bg-surface/50 p-3 rounded-lg">
                            <p className="text-xs text-text-muted">Expected Holdings</p>
                            {statsLoading ? (
                              <div className="animate-pulse bg-gray-300 h-4 w-20 rounded mt-1"></div>
                            ) : (
                              <p className="font-medium text-text">
                                {statistics?.expected_holdings_thb || '0.00'} THB
                              </p>
                            )}
                          </div>
                          <div className="bg-surface/50 p-3 rounded-lg">
                            <p className="text-xs text-text-muted">Actual User Balances</p>
                            {statsLoading ? (
                              <div className="animate-pulse bg-gray-300 h-4 w-20 rounded mt-1"></div>
                            ) : (
                              <p className="font-medium text-text">
                                {statistics?.actual_user_balances_thb || '0.00'} THB
                              </p>
                            )}
                          </div>
                          <div className={`p-3 rounded-lg ${
                            statistics?.has_discrepancy 
                              ? 'bg-red-500/10' 
                              : 'bg-green-500/10'
                          }`}>
                            <p className="text-xs text-text-muted">Discrepancy Amount</p>
                            {statsLoading ? (
                              <div className="animate-pulse bg-gray-300 h-4 w-20 rounded mt-1"></div>
                            ) : (
                              <p className={`font-bold ${
                                statistics?.has_discrepancy ? 'text-red-500' : 'text-green-500'
                              }`}>
                                {statistics?.discrepancy_amount || '0.00'} THB
                              </p>
                            )}
                          </div>
                        </div>
                        
                        {statistics?.has_discrepancy && (
                          <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                            <p className="text-sm text-red-500 font-medium">
                              {statistics.discrepancy_type === 'excess' 
                                ? '⚠️ Excess funds detected - Possible unauthorized deposits or balance manipulation'
                                : statistics.discrepancy_type === 'shortage'
                                ? '⚠️ Shortage detected - Possible unauthorized withdrawals or missing deposits'
                                : '⚠️ Discrepancy detected - Values do not match expected calculations'
                              }
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
              
              {/* Transaction Status Cards (2x2 grid) */}
              <div className="grid grid-cols-2 gap-4">
                <Card className="border-border/50">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <CheckCircle className="w-5 h-5 text-green-500" />
                      <div>
                        <p className="font-medium text-text">Completed</p>
                        {statsLoading ? (
                          <div className="animate-pulse bg-gray-300 h-4 w-16 rounded mt-1"></div>
                        ) : (
                          <p className="text-sm text-text-muted">{statistics?.completed_transactions || 0} transactions</p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-border/50">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <Clock className="w-5 h-5 text-yellow-500" />
                      <div>
                        <p className="font-medium text-text">Pending</p>
                        {statsLoading ? (
                          <div className="animate-pulse bg-gray-300 h-4 w-16 rounded mt-1"></div>
                        ) : (
                          <p className="text-sm text-text-muted">{statistics?.pending_transactions || 0} transactions</p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-border/50">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <XCircle className="w-5 h-5 text-red-500" />
                      <div>
                        <p className="font-medium text-text">Failed</p>
                        {statsLoading ? (
                          <div className="animate-pulse bg-gray-300 h-4 w-16 rounded mt-1"></div>
                        ) : (
                          <p className="text-sm text-text-muted">{statistics?.failed_transactions || 0} transactions</p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-border/50">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <ArrowUpRight className="w-5 h-5 text-purple-500" />
                      <div>
                        <p className="font-medium text-text">Reversals</p>
                        {statsLoading ? (
                          <div className="animate-pulse bg-gray-300 h-4 w-16 rounded mt-1"></div>
                        ) : (
                          <p className="text-sm text-text-muted">{statistics?.reversal_transactions || 0} transactions</p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>

          {/* Filters */}
          <div className="p-6 bg-surface border-b border-border/50">
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
                  <Input
                    placeholder="Search by ID or user email..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 bg-bg border-border/50"
                  />
                </div>
              </div>
              
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-[180px] bg-bg border-border/50">
                  <SelectValue placeholder="Filter by type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="CREDIT">Credit</SelectItem>
                  <SelectItem value="CREDIT_HOLD">Credit Hold</SelectItem>
                  <SelectItem value="DEBIT">Debit</SelectItem>
                  <SelectItem value="DEBIT_HOLD">Debit Hold</SelectItem>
                </SelectContent>
              </Select>

              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-[180px] bg-bg border-border/50">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Transactions Table */}
          <div className="p-6">
            <Card className="border-border/50">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border/50 bg-surface">
                        <th className="text-left py-4 px-6 text-sm font-medium text-text-muted">ID</th>
                        <th className="text-left py-4 px-6 text-sm font-medium text-text-muted">User</th>
                        <th className="text-left py-4 px-6 text-sm font-medium text-text-muted">Type</th>
                        <th className="text-left py-4 px-6 text-sm font-medium text-text-muted">Amount THB</th>
                        <th className="text-left py-4 px-6 text-sm font-medium text-text-muted">Amount Crypto</th>
                        <th className="text-left py-4 px-6 text-sm font-medium text-text-muted">Asset</th>
                        <th className="text-left py-4 px-6 text-sm font-medium text-text-muted">Reference ID</th>
                        <th className="text-left py-4 px-6 text-sm font-medium text-text-muted">Status</th>
                        <th className="text-left py-4 px-6 text-sm font-medium text-text-muted">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        <tr>
                          <td colSpan={9} className="py-8 text-center text-text-muted">
                            Loading transactions...
                          </td>
                        </tr>
                      ) : error ? (
                        <tr>
                          <td colSpan={9} className="py-8 text-center text-red-500">
                            Error: {error}
                          </td>
                        </tr>
                      ) : transactions.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="py-8 text-center text-text-muted">
                            No transactions found
                          </td>
                        </tr>
                      ) : (
                        transactions.map((transaction) => (
                          <motion.tr 
                            key={transaction.id}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            onClick={() => openRowDetail(transaction)}
                            className={`border-b border-border/30 hover:bg-surface/50 transition-colors ${
                              isNarrowScreen
                                ? 'cursor-pointer md:cursor-default active:bg-surface/70'
                                : ''
                            }`}
                            title={isNarrowScreen ? 'Tap for full details' : undefined}
                          >
                            <td className="py-4 px-6 text-sm font-mono text-text">{transaction.id}</td>
                            <td className="py-4 px-6 text-sm text-text">
                              <div>
                                <div className="font-medium">{transaction.user_name}</div>
                                <div className="text-text-muted text-xs">{transaction.user_email}</div>
                              </div>
                            </td>
                            <td className="py-4 px-6">
                              <div className="flex items-center gap-2">
                                <div className={`p-1 rounded ${getTypeColor(transaction.type)}`}>
                                  {getTypeIcon(transaction.type)}
                                </div>
                                <span className="text-sm text-text">{transaction.type}</span>
                              </div>
                            </td>
                            <td className="py-4 px-6 text-sm text-text">{transaction.amount_thb} THB</td>
                            <td className="py-4 px-6 text-sm text-text">{transaction.amount_crypto}</td>
                            <td className="py-4 px-6 text-sm text-text">{transaction.crypto_asset}</td>
                            <td className="py-4 px-6 text-sm font-mono text-text">{transaction.ref_id}</td>
                            <td className="py-4 px-6">
                              <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                                transaction.status === 'completed' ? 'bg-green-500/10 text-green-500' :
                                transaction.status === 'pending' ? 'bg-yellow-500/10 text-yellow-500' :
                                'bg-red-500/10 text-red-500'
                              }`}>
                                {transaction.status}
                              </span>
                            </td>
                            <td className="py-4 px-6 text-sm text-text-muted">
                              {format(new Date(transaction.created_at), 'MMM dd, yyyy h:mm a')}
                            </td>
                          </motion.tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                <div className="flex items-center justify-between p-6 border-t border-border/50">
                  <p className="text-sm text-text-muted">
                    {pagination ? (
                      `Showing ${pagination.from || 0} to ${pagination.to || 0} of ${pagination.total} results`
                    ) : (
                      'Loading...'
                    )}
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                      disabled={!pagination || currentPage === 1}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <span className="px-3 py-1 text-sm text-text">
                      Page {currentPage} {pagination && `of ${pagination.last_page}`}
                    </span>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setCurrentPage(currentPage + 1)}
                      disabled={!pagination || currentPage >= pagination.last_page}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
      </AdminLayout>

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent
          className="bg-surface border-border/50 max-h-[90vh] overflow-y-auto sm:max-w-lg"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>Transaction #{detailTx?.id}</DialogTitle>
            <DialogDescription className="text-left">
              Full details (shown on small screens when you tap a row).
            </DialogDescription>
          </DialogHeader>
          {detailTx && (
            <div className="grid gap-4 py-2 text-sm">
              <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                <span className="text-text-muted">User</span>
                <span>
                  <span className="font-medium text-text">{detailTx.user_name}</span>
                  <br />
                  <span className="text-xs text-text-muted break-all">{detailTx.user_email}</span>
                </span>
                <span className="text-text-muted">User ID</span>
                <span className="font-mono text-xs break-all">{detailTx.user_id}</span>
                <span className="text-text-muted">Type</span>
                <span className="flex items-center gap-2">
                  <span className={`inline-flex p-1 rounded ${getTypeColor(detailTx.type)}`}>
                    {getTypeIcon(detailTx.type)}
                  </span>
                  {detailTx.type}
                </span>
                <span className="text-text-muted">Amount THB</span>
                <span>{detailTx.amount_thb} THB</span>
                <span className="text-text-muted">Amount crypto</span>
                <span>{detailTx.amount_crypto}</span>
                <span className="text-text-muted">Asset</span>
                <span>{detailTx.crypto_asset}</span>
                <span className="text-text-muted">Reference ID</span>
                <span className="font-mono text-xs break-all">{detailTx.ref_id}</span>
                <span className="text-text-muted">Idempotency</span>
                <span className="font-mono text-xs break-all">{detailTx.idempotency_key || '—'}</span>
                <span className="text-text-muted">Status</span>
                <span>
                  <span
                    className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                      detailTx.status === 'completed'
                        ? 'bg-green-500/10 text-green-500'
                        : detailTx.status === 'pending'
                          ? 'bg-yellow-500/10 text-yellow-500'
                          : 'bg-red-500/10 text-red-500'
                    }`}
                  >
                    {detailTx.status}
                  </span>
                </span>
                <span className="text-text-muted">Notes</span>
                <span className="break-words whitespace-pre-wrap">{detailTx.notes || '—'}</span>
                <span className="text-text-muted">Flags</span>
                <span className="text-xs text-text-muted">
                  Credit: {detailTx.is_credit ? 'yes' : 'no'} · Debit: {detailTx.is_debit ? 'yes' : 'no'} · Affects
                  balance: {detailTx.affects_balance ? 'yes' : 'no'}
                </span>
                <span className="text-text-muted">Created</span>
                <span>{format(new Date(detailTx.created_at), 'MMM dd, yyyy h:mm a')}</span>
                <span className="text-text-muted">Updated</span>
                <span>{format(new Date(detailTx.updated_at), 'MMM dd, yyyy h:mm a')}</span>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button type="button" className="w-full sm:w-auto bg-brand text-white hover:bg-brand/90" onClick={() => setDetailOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminGuard>
  );
}