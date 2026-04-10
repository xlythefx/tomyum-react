import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { format, parseISO } from 'date-fns';
import {
  Search,
  Activity,
  Shield,
  Clock,
  AlertCircle,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { AdminGuard } from '@/components/guards/AdminGuard';
import { adminAPI } from '@/lib/adminAPI';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { Skeleton } from '@/components/ui/Skeleton';
interface ApiUsageEndpointRow {
  endpoint: string;
  method: string;
  total_calls: number;
  failed_calls: number;
  avg_response_time: string;
  last_hour: number;
  status: string;
  top_users: string[];
  last_call: string;
}

interface ApiUsageSuspiciousRow {
  id: number;
  type: string;
  endpoint: string;
  user: string;
  attempts: number;
  timestamp: string;
  severity: string;
}

interface ApiUsagePayload {
  statistics: {
    total_calls: number;
    failed_calls: number;
    failure_rate_percent: string;
    avg_response_ms: number;
  };
  endpoints: ApiUsageEndpointRow[];
  suspicious_activities: ApiUsageSuspiciousRow[];
}

function parseLastCall(isoOrSql: string): Date {
  try {
    if (isoOrSql.includes('T')) {
      return parseISO(isoOrSql);
    }
    return new Date(isoOrSql.replace(' ', 'T'));
  } catch {
    return new Date();
  }
}

export default function ApiUsage() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterEndpoint, setFilterEndpoint] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [timeRange, setTimeRange] = useState('24h');

  const [payload, setPayload] = useState<ApiUsagePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUsage = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminAPI.getApiUsage({ time_range: timeRange });
      if (res.success && res.data) {
        setPayload(res.data as ApiUsagePayload);
      } else {
        setError('Unexpected response from API');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load API usage');
    } finally {
      setLoading(false);
    }
  }, [timeRange]);

  useEffect(() => {
    fetchUsage();
  }, [fetchUsage]);

  const apiEndpoints = payload?.endpoints ?? [];
  const suspiciousActivities = payload?.suspicious_activities ?? [];
  const stats = payload?.statistics;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'normal':
        return <Badge className="bg-green-500/10 text-green-500 border-green-500/20">Normal</Badge>;
      case 'warning':
        return <Badge className="bg-yellow-500/10 text-yellow-500 border-yellow-500/20">Warning</Badge>;
      case 'critical':
        return <Badge className="bg-red-500/10 text-red-500 border-red-500/20">Critical</Badge>;
      default:
        return null;
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'high':
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      case 'medium':
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case 'low':
        return <Shield className="w-4 h-4 text-blue-500" />;
      default:
        return null;
    }
  };

  const filteredEndpoints = apiEndpoints.filter((endpoint) => {
    const matchesSearch =
      endpoint.endpoint.toLowerCase().includes(searchTerm.toLowerCase()) ||
      endpoint.method.toLowerCase().includes(searchTerm.toLowerCase());
    const cat = filterEndpoint;
    const matchesEndpoint =
      cat === 'all' ||
      (cat === 'auth' && endpoint.endpoint.includes('/login')) ||
      (cat === 'wallet' && endpoint.endpoint.includes('balance')) ||
      (cat === 'transaction' && endpoint.endpoint.includes('ledger')) ||
      (cat === 'swap' && endpoint.endpoint.includes('swap'));
    const matchesStatus = filterStatus === 'all' || endpoint.status === filterStatus;
    return matchesSearch && matchesEndpoint && matchesStatus;
  });

  const totalApiCalls = stats?.total_calls ?? 0;
  const totalFailedCalls = stats?.failed_calls ?? 0;
  const failureRate = stats?.failure_rate_percent ?? '0.00';
  const avgResponseMs = stats?.avg_response_ms ?? 0;
  const progressValue = Math.min(100, Math.round((avgResponseMs / 2000) * 100));

  const rangeLabel =
    timeRange === '1h'
      ? 'Last hour'
      : timeRange === '24h'
        ? 'Last 24 hours'
        : timeRange === '7d'
          ? 'Last 7 days'
          : 'Last 30 days';

  return (
    <AdminGuard>
      <AdminLayout
        title="API Usage Monitor"
        headerRight={
          <>
            <Button variant="outline" size="sm" onClick={() => fetchUsage()} disabled={loading}>
              <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Select value={timeRange} onValueChange={setTimeRange}>
              <SelectTrigger className="w-[min(100%,180px)] bg-bg border-border/50">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1h">Last Hour</SelectItem>
                <SelectItem value="24h">Last 24 Hours</SelectItem>
                <SelectItem value="7d">Last 7 Days</SelectItem>
                <SelectItem value="30d">Last 30 Days</SelectItem>
              </SelectContent>
            </Select>
          </>
        }
      >
          {error && (
            <div className="px-6 pt-4">
              <Card className="border-red-500/30 bg-red-500/5">
                <CardContent className="py-4 text-sm text-red-600">{error}</CardContent>
              </Card>
            </div>
          )}

          <div className="p-6 grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="border-border/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-text-muted">Total API Calls</CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Skeleton className="h-8 w-24" />
                ) : (
                  <>
                    <div className="text-2xl font-bold text-text">{totalApiCalls.toLocaleString()}</div>
                    <p className="text-xs text-text-muted mt-1">{rangeLabel}</p>
                  </>
                )}
              </CardContent>
            </Card>

            <Card className="border-border/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-text-muted">Failed Calls</CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Skeleton className="h-8 w-24" />
                ) : (
                  <>
                    <div className="text-2xl font-bold text-text">{totalFailedCalls.toLocaleString()}</div>
                    <p className="text-xs text-text-muted mt-1">
                      <span className="text-red-500">{failureRate}%</span> failure rate
                    </p>
                  </>
                )}
              </CardContent>
            </Card>

            <Card className="border-border/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-text-muted">Avg Response Time</CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Skeleton className="h-8 w-20" />
                ) : (
                  <>
                    <div className="text-2xl font-bold text-text">{avgResponseMs}ms</div>
                    <Progress value={progressValue} className="mt-2 h-1" />
                  </>
                )}
              </CardContent>
            </Card>

            <Card className="border-border/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-text-muted">Suspicious Activities</CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Skeleton className="h-8 w-12" />
                ) : (
                  <>
                    <div className="text-2xl font-bold text-brand">{suspiciousActivities.length}</div>
                    <p className="text-xs text-text-muted mt-1">
                      <AlertTriangle className="inline w-3 h-3 text-yellow-500 mr-1" />
                      IPs with many 401/403 responses
                    </p>
                  </>
                )}
              </CardContent>
            </Card>
          </div>

          {!loading && suspiciousActivities.length > 0 && (
            <div className="px-6">
              <Card className="border-yellow-500/20 bg-yellow-500/5">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-yellow-500" />
                    Suspicious activity (auth failures by IP)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {suspiciousActivities.slice(0, 5).map((activity) => (
                      <div key={activity.id} className="flex items-center justify-between p-3 bg-bg rounded-lg">
                        <div className="flex items-center gap-3">
                          {getSeverityIcon(activity.severity)}
                          <div>
                            <p className="text-sm font-medium text-text">{activity.type}</p>
                            <p className="text-xs text-text-muted">
                              {activity.endpoint} • {activity.user} • {activity.attempts} attempts
                            </p>
                          </div>
                        </div>
                        <span className="text-xs text-text-muted">
                          {format(parseLastCall(String(activity.timestamp)), 'MMM dd, h:mm a')}
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          <div className="p-6 pt-4">
            <div className="flex flex-col lg:flex-row gap-4 mb-6">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
                  <Input
                    placeholder="Search endpoints..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 bg-bg border-border/50"
                  />
                </div>
              </div>

              <Select value={filterEndpoint} onValueChange={setFilterEndpoint}>
                <SelectTrigger className="w-[200px] bg-bg border-border/50">
                  <SelectValue placeholder="Filter by endpoint" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Endpoints</SelectItem>
                  <SelectItem value="auth">Authentication</SelectItem>
                  <SelectItem value="wallet">Wallet</SelectItem>
                  <SelectItem value="transaction">Transaction</SelectItem>
                  <SelectItem value="swap">Swap</SelectItem>
                </SelectContent>
              </Select>

              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-[180px] bg-bg border-border/50">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="normal">Normal</SelectItem>
                  <SelectItem value="warning">Warning</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Card className="border-border/50">
              <CardHeader>
                <CardTitle>API Endpoints</CardTitle>
                <CardDescription>
                  Aggregated from request logs (method + path). Data appears after traffic hits the API.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  {loading ? (
                    <div className="p-6 space-y-3">
                      <Skeleton className="h-10 w-full" />
                      <Skeleton className="h-10 w-full" />
                      <Skeleton className="h-10 w-full" />
                    </div>
                  ) : filteredEndpoints.length === 0 ? (
                    <div className="p-8 text-center text-text-muted text-sm">
                      No API logs in this range yet. Use the app or dev tools to call the API — each request is recorded.
                    </div>
                  ) : (
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-border/50 bg-surface">
                          <th className="text-left py-4 px-6 text-sm font-medium text-text-muted">Endpoint</th>
                          <th className="text-left py-4 px-6 text-sm font-medium text-text-muted">Method</th>
                          <th className="text-left py-4 px-6 text-sm font-medium text-text-muted">Total Calls</th>
                          <th className="text-left py-4 px-6 text-sm font-medium text-text-muted">Failed</th>
                          <th className="text-left py-4 px-6 text-sm font-medium text-text-muted">Avg Response</th>
                          <th className="text-left py-4 px-6 text-sm font-medium text-text-muted">Last Hour</th>
                          <th className="text-left py-4 px-6 text-sm font-medium text-text-muted">Status</th>
                          <th className="text-left py-4 px-6 text-sm font-medium text-text-muted">Last Call</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredEndpoints.map((endpoint, index) => (
                          <motion.tr
                            key={`${endpoint.endpoint}-${endpoint.method}`}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: index * 0.03 }}
                            className="border-b border-border/30 hover:bg-surface/50 transition-colors"
                          >
                            <td className="py-4 px-6">
                              <div>
                                <p className="text-sm font-mono text-text">{endpoint.endpoint}</p>
                                <p className="text-xs text-text-muted">
                                  Top: {endpoint.top_users[0] ?? '—'}
                                </p>
                              </div>
                            </td>
                            <td className="py-4 px-6">
                              <Badge variant="outline" className="font-mono">
                                {endpoint.method}
                              </Badge>
                            </td>
                            <td className="py-4 px-6 text-sm text-text">
                              {endpoint.total_calls.toLocaleString()}
                            </td>
                            <td className="py-4 px-6">
                              <span className="text-sm text-red-500">{endpoint.failed_calls}</span>
                            </td>
                            <td className="py-4 px-6 text-sm text-text">{endpoint.avg_response_time}</td>
                            <td className="py-4 px-6">
                              <div className="flex items-center gap-2">
                                <Activity className="w-3 h-3 text-text-muted" />
                                <span className="text-sm text-text">{endpoint.last_hour}</span>
                              </div>
                            </td>
                            <td className="py-4 px-6">{getStatusBadge(endpoint.status)}</td>
                            <td className="py-4 px-6 text-sm text-text-muted">
                              <div className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {format(parseLastCall(endpoint.last_call), 'MMM dd, h:mm a')}
                              </div>
                            </td>
                          </motion.tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
      </AdminLayout>
    </AdminGuard>
  );
}
