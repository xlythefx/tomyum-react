import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle,
  RefreshCw,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/Skeleton';
import { AdminGuard } from '@/components/guards/AdminGuard';
import { adminAPI } from '@/lib/adminAPI';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { cn } from '@/lib/utils';

const sectionEase = [0.22, 1, 0.36, 1] as const;

interface StatisticsResponse {
  success: boolean;
  data: {
    total_deposits_thb: string;
    total_withdrawals_thb: string;
    total_commission_thb: string;
    current_holdings_thb: string;
    expected_holdings_thb: string;
    actual_user_balances_thb: string;
    discrepancy_amount: string;
    has_discrepancy: boolean;
    discrepancy_type: string;
    total_users: number;
    raw: {
      total_deposits: number;
      total_withdrawals: number;
      total_commission: number;
      current_holdings: number;
      actual_user_balances: number;
      expected_holdings: number;
      discrepancy: number;
    };
  };
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [statistics, setStatistics] = useState<StatisticsResponse['data'] | null>(null);
  /** True until the first request finishes (success or error). Drives skeletons only on first paint. */
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  /** True while any fetch is in flight after the first load — keeps values visible during refresh. */
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null);

  const loading = isInitialLoad;
  const prefersReducedMotion = useReducedMotion();

  const motionDuration = prefersReducedMotion ? 0 : 0.45;
  const contentDuration = prefersReducedMotion ? 0 : 0.4;

  const { staggerContainer, sectionItem } = useMemo(() => {
    const stagger = prefersReducedMotion ? 0 : 0.08;
    const delay = prefersReducedMotion ? 0 : 0.04;
    return {
      staggerContainer: {
        hidden: { opacity: 0 },
        show: {
          opacity: 1,
          transition: { staggerChildren: stagger, delayChildren: delay },
        },
      },
      sectionItem: {
        hidden: { opacity: 0, y: prefersReducedMotion ? 0 : 12 },
        show: {
          opacity: 1,
          y: 0,
          transition: { duration: motionDuration, ease: sectionEase },
        },
      },
    };
  }, [prefersReducedMotion, motionDuration]);

  // Fetch statistics from API
  const fetchStatistics = async () => {
    try {
      if (!isInitialLoad) setIsRefreshing(true);
      setError(null);

      const adminAuth = localStorage.getItem('adminAuth');
      if (!adminAuth) {
        navigate('/admin/login');
        return;
      }

      const data = await adminAPI.getLedgerStatistics();
      
      if (data.success) {
        setStatistics(data.data);
        setLastUpdatedAt(new Date());
      } else {
        throw new Error('Failed to load statistics');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      console.error('Error fetching statistics:', err);
    } finally {
      setIsInitialLoad(false);
      setIsRefreshing(false);
    }
  };

  // Fetch data when component mounts
  useEffect(() => {
    fetchStatistics();
  }, []);

  // Add refresh functionality
  const handleRefresh = () => {
    fetchStatistics();
  };

  const suspiciousActivities = [
    { 
      id: 1, 
      type: 'Rate Limit Breach',
      description: 'Login auth controller called 200 times in 10 minutes',
      ip: '192.168.1.45',
      time: '5 min ago',
      severity: 'high',
      count: 200
    },
    { 
      id: 2, 
      type: 'Multiple Failed Logins',
      description: 'User attempted login 15 times with wrong password',
      ip: '203.150.45.12',
      time: '12 min ago',
      severity: 'medium',
      count: 15
    },
    { 
      id: 3, 
      type: 'Unusual Transaction Pattern',
      description: 'Rapid small deposits followed by large withdrawal',
      ip: '45.117.234.89',
      time: '25 min ago',
      severity: 'high',
      count: 8
    },
    { 
      id: 4, 
      type: 'API Abuse',
      description: 'Exchange rate endpoint called 500 times in 5 minutes',
      ip: '178.234.56.78',
      time: '32 min ago',
      severity: 'medium',
      count: 500
    },
    { 
      id: 5, 
      type: 'Account Enumeration',
      description: 'Sequential email addresses tested for existence',
      ip: '91.203.145.67',
      time: '45 min ago',
      severity: 'low',
      count: 50
    }
  ];

  return (
    <AdminGuard>
      <AdminLayout
        title="Dashboard Overview"
        headerRight={
          <>
            <div className="hidden text-sm text-text-muted tabular-nums sm:block">
              Last updated:{' '}
              {loading && !lastUpdatedAt
                ? '…'
                : lastUpdatedAt
                  ? lastUpdatedAt.toLocaleString()
                  : '—'}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={loading || isRefreshing}
              className="flex items-center gap-2"
            >
              <RefreshCw
                className={cn('h-4 w-4', (loading || isRefreshing) && 'animate-spin')}
                aria-hidden
              />
              Refresh
            </Button>
          </>
        }
      >
        <motion.div
          className="p-6"
          variants={staggerContainer}
          initial="hidden"
          animate="show"
        >
          <motion.div variants={sectionItem} className="mb-8">
            {/* Balance Verification Card */}
            <Card
              className={cn(
                'border-2 transition-colors',
                loading
                  ? 'border-border/60 bg-muted/10'
                  : statistics?.has_discrepancy
                    ? 'border-red-500/50 bg-red-500/5'
                    : 'border-green-500/50 bg-green-500/5',
              )}
            >
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  {loading ? (
                    <Skeleton className="h-5 w-5 shrink-0 rounded-md" aria-hidden />
                  ) : statistics?.has_discrepancy ? (
                    <AlertTriangle className="w-5 h-5 text-red-500" />
                  ) : (
                    <CheckCircle className="w-5 h-5 text-green-500" />
                  )}
                  Balance Verification
                </CardTitle>
                <CardDescription>
                  {loading ? (
                    <span className="inline-block pt-0.5">
                      <Skeleton className="h-4 w-[min(100%,20rem)]" />
                    </span>
                  ) : statistics?.has_discrepancy ? (
                    'Discrepancy detected in system balance'
                  ) : (
                    'System balance integrity check'
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-3" aria-busy="true" aria-label="Loading balance statistics">
                    <div className="flex justify-between items-center py-2 border-b border-border/30">
                      <span className="text-sm text-text-muted">Total Deposits</span>
                      <Skeleton className="h-4 w-28" />
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-border/30">
                      <span className="text-sm text-text-muted">- Total Withdrawn</span>
                      <Skeleton className="h-4 w-28" />
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-border/30">
                      <span className="text-sm text-text-muted">- Commission (5%)</span>
                      <Skeleton className="h-4 w-24" />
                    </div>
                    <div className="flex justify-between items-center pt-3">
                      <span className="text-base font-semibold text-text">= Expected Holdings</span>
                      <Skeleton className="h-5 w-32" />
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-border/30">
                      <span className="text-sm text-text-muted">Actual User Balances</span>
                      <Skeleton className="h-4 w-28" />
                    </div>
                    <div className="flex justify-between items-center pt-3">
                      <span className="text-base font-semibold text-text">Discrepancy</span>
                      <Skeleton className="h-5 w-32" />
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-border/30">
                      <span className="text-sm text-text-muted">Total Users</span>
                      <Skeleton className="h-4 w-16" />
                    </div>
                    <div className="mt-4 p-3 rounded-lg border border-border/40 bg-muted/20">
                      <Skeleton className="h-4 w-full max-w-md" />
                      <Skeleton className="mt-2 h-3 w-4/5 max-w-sm" />
                    </div>
                  </div>
                ) : error ? (
                  <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
                    <p className="text-sm text-red-500 font-medium">Error: {error}</p>
                  </div>
                ) : statistics ? (
                  <div className="relative">
                    {isRefreshing ? (
                      <div
                        className="pointer-events-none absolute inset-0 z-[1] rounded-md bg-surface/55 backdrop-blur-[1px] transition-opacity duration-300"
                        aria-busy="true"
                        aria-label="Refreshing statistics"
                      />
                    ) : null}
                    <motion.div
                      className="space-y-3"
                      initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: contentDuration, ease: sectionEase }}
                    >
                    <div className="flex justify-between items-center py-2 border-b border-border/30">
                      <span className="text-sm text-text-muted">Total Deposits</span>
                      <span className="text-sm font-medium text-green-500">{statistics.total_deposits_thb} THB</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-border/30">
                      <span className="text-sm text-text-muted">- Total Withdrawn</span>
                      <span className="text-sm font-medium text-red-500">{statistics.total_withdrawals_thb} THB</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-border/30">
                      <span className="text-sm text-text-muted">- Commission (5%)</span>
                      <span className="text-sm font-medium text-purple-500">{statistics.total_commission_thb} THB</span>
                    </div>
                    <div className="flex justify-between items-center pt-3">
                      <span className="text-base font-semibold text-text">= Expected Holdings</span>
                      <span className="text-base font-bold text-blue-500">{statistics.expected_holdings_thb} THB</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-border/30">
                      <span className="text-sm text-text-muted">Actual User Balances</span>
                      <span className="text-sm font-medium text-text">{statistics.actual_user_balances_thb} THB</span>
                    </div>
                    <div className="flex justify-between items-center pt-3">
                      <span className="text-base font-semibold text-text">Discrepancy</span>
                      <span className={`text-base font-bold ${
                        statistics.has_discrepancy ? 'text-red-500' : 'text-green-500'
                      }`}>
                        {statistics.discrepancy_amount} THB
                      </span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-border/30">
                      <span className="text-sm text-text-muted">Total Users</span>
                      <span className="text-sm font-medium text-text">{statistics.total_users || 0} users</span>
                    </div>
                    
                    {statistics.has_discrepancy ? (
                      <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                        <p className="text-sm text-red-500 font-medium">
                          ⚠️ Discrepancy detected: {statistics.discrepancy_type === 'excess' 
                            ? 'Excess funds detected - Possible unauthorized deposits or balance manipulation'
                            : statistics.discrepancy_type === 'shortage'
                            ? 'Shortage detected - Possible unauthorized withdrawals or missing deposits'
                            : 'Values do not match expected calculations'
                          }
                        </p>
                      </div>
                    ) : (
                      <div className="mt-4 p-3 bg-green-500/10 border border-green-500/20 rounded-lg">
                        <p className="text-sm text-green-500 font-medium">✓ Balance Verified - All values match</p>
                      </div>
                    )}
                    </motion.div>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          </motion.div>

          <motion.div variants={sectionItem}>
            {/* App Insights — sample alerts; skeleton rows match dashboard load so the section doesn’t pop in early */}
            <Card className="border-border/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  {loading ? (
                    <Skeleton className="h-5 w-5 shrink-0 rounded-md" aria-hidden />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-red-500" />
                  )}
                  App Insights
                </CardTitle>
                <CardDescription>
                  {loading ? (
                    <span className="inline-block pt-0.5">
                      <Skeleton className="h-4 w-[min(100%,18rem)]" />
                    </span>
                  ) : (
                    'Suspicious activities and security alerts'
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {loading ? (
                    <div aria-busy="true" aria-label="Loading security insights" className="space-y-4">
                      {[0, 1, 2, 3].map((i) => (
                        <div
                          key={i}
                          className="p-4 rounded-lg border border-border/50 space-y-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <Skeleton className="h-6 w-14 rounded-full" />
                              <Skeleton className="h-5 w-40" />
                            </div>
                            <Skeleton className="h-4 w-16 shrink-0" />
                          </div>
                          <Skeleton className="h-4 w-full" />
                          <Skeleton className="h-4 w-[92%]" />
                          <div className="flex items-center justify-between gap-3 pt-1">
                            <div className="flex flex-wrap gap-4">
                              <Skeleton className="h-3 w-36" />
                              <Skeleton className="h-3 w-24" />
                            </div>
                            <Skeleton className="h-8 w-24 rounded-md" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    suspiciousActivities.map((activity, idx) => (
                      <motion.div
                        key={activity.id}
                        initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: contentDuration,
                          delay: prefersReducedMotion ? 0 : idx * 0.04,
                          ease: sectionEase,
                        }}
                        className="p-4 rounded-lg border border-border/50 hover:border-border transition-colors"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                                activity.severity === 'high'
                                  ? 'bg-red-500/10 text-red-500'
                                  : activity.severity === 'medium'
                                    ? 'bg-yellow-500/10 text-yellow-500'
                                    : 'bg-blue-500/10 text-blue-500'
                              }`}
                            >
                              {activity.severity.toUpperCase()}
                            </span>
                            <span className="text-sm font-medium text-text">{activity.type}</span>
                          </div>
                          <span className="text-xs text-text-muted">{activity.time}</span>
                        </div>
                        <p className="text-sm text-text-muted mb-2">{activity.description}</p>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <span className="text-xs text-text-muted">IP: {activity.ip}</span>
                            <span className="text-xs text-text-muted">Count: {activity.count}</span>
                          </div>
                          <Button size="sm" variant="outline" className="text-xs">
                            Investigate
                          </Button>
                        </div>
                      </motion.div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </motion.div>
      </AdminLayout>
    </AdminGuard>
  );
}