import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AdminGuard } from '@/components/guards/AdminGuard';
import { adminAPI } from '@/lib/adminAPI';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import {
  Search,
  UserPlus,
  Users,
  RefreshCw,
  CheckCircle,
  XCircle,
  ShieldOff,
  Shield,
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { formatDisplayNumber } from '@/lib/utils';

interface User {
  uni_id: string;
  name: string;
  email: string;
  status: 'active' | 'suspended';
  is_verified: boolean;
  balance_thb: number;
  profile_image?: string;
  /** Legacy/alternate key from some API responses */
  avatar_url?: string;
  created_at: string;
  updated_at: string;
  total_deposits_thb?: number;
  total_withdrawals_thb?: number;
}

interface UsersResponse {
  success: boolean;
  data: {
    users: User[];
    pagination: {
      current_page: number;
      last_page: number;
      per_page: number;
      total: number;
      from: number;
      to: number;
    };
    summary: {
      total_users: number;
      active_users: number;
      suspended_users: number;
      verified_users: number;
      unverified_users: number;
    };
  };
}

function numThb(v: unknown): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  const n = parseFloat(String(v ?? ''));
  return Number.isFinite(n) ? n : 0;
}

function AdminUserAvatar({ name, imageUrl }: { name: string; imageUrl?: string | null }) {
  const [failed, setFailed] = useState(false);
  const showImg = Boolean(imageUrl && !failed);

  useEffect(() => {
    setFailed(false);
  }, [imageUrl]);

  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand/10 ring-1 ring-border/40">
      {showImg ? (
        <img
          src={imageUrl!}
          alt=""
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-orange-500 to-amber-600 text-sm font-bold text-white dark:from-orange-500 dark:to-yellow-600">
          {(name || '?').charAt(0).toUpperCase()}
        </span>
      )}
    </div>
  );
}

interface StatisticsResponse {
  success: boolean;
  data: {
    total_users: number;
    active_users: number;
    suspended_users: number;
    verified_users: number;
    unverified_users: number;
    recent_registrations_24h: number;
    users_with_balance: number;
    total_balance_thb: string;
    avg_balance_thb: string;
    verification_rate: number;
    active_rate: number;
  };
}

export default function AdminUsers() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<User[]>([]);
  const [statistics, setStatistics] = useState<StatisticsResponse['data'] | null>(null);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterVerified, setFilterVerified] = useState('all');
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    per_page: 15,
    total: 0,
    from: 0,
    to: 0
  });

  // Fetch users data
  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);

      const adminAuth = localStorage.getItem('adminAuth');
      if (!adminAuth) return;

      const data = await adminAPI.getUsers({
        page: currentPage,
        per_page: 15,
        ...(searchTerm && { search: searchTerm }),
        ...(filterStatus && filterStatus !== 'all' && { status: filterStatus }),
        ...(filterVerified && filterVerified !== 'all' && { verified: filterVerified }),
      });
      
      if (data.success) {
        setUsers(data.data.users);
        setPagination(data.data.pagination);
      } else {
        throw new Error('Failed to load users');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      console.error('Error fetching users:', err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch statistics
  const fetchStatistics = async () => {
    try {
      setStatsLoading(true);

      const adminAuth = localStorage.getItem('adminAuth');
      if (!adminAuth) return;

      const data = await adminAPI.getUsersStatistics();
      
      if (data.success) {
        setStatistics(data.data);
      }
    } catch (err) {
      console.error('Error fetching statistics:', err);
    } finally {
      setStatsLoading(false);
    }
  };

  // Update user status
  const updateUserStatus = async (userId: string, status: 'active' | 'suspended') => {
    try {
      if (!userId) {
        console.error('User ID is undefined or null');
        toast({
          title: 'Error',
          description: 'User ID is missing',
          variant: 'destructive',
        });
        return;
      }

      const adminAuth = localStorage.getItem('adminAuth');
      if (!adminAuth) return;

      const data = await adminAPI.updateUserStatus(userId, status);
      
      if (data.success) {
        // Update local state
        setUsers(prevUsers => 
          prevUsers.map(user => 
            user.uni_id === userId ? { ...user, status } : user
          )
        );
        
        // Refresh statistics
        fetchStatistics();
        
        toast({
          title: 'Status Updated',
          description: `User status changed to ${status}`,
        });
      }
    } catch (err) {
      console.error('Error updating user status:', err);
      toast({
        title: 'Error',
        description: 'Failed to update user status',
        variant: 'destructive',
      });
    }
  };

  // Update user verification
  const updateUserVerification = async (userId: string, isVerified: boolean) => {
    try {
      if (!userId) {
        console.error('User ID is undefined or null');
        toast({
          title: 'Error',
          description: 'User ID is missing',
          variant: 'destructive',
        });
        return;
      }

      const adminAuth = localStorage.getItem('adminAuth');
      if (!adminAuth) return;

      const data = await adminAPI.updateUserVerification(userId, isVerified);
      
      if (data.success) {
        // Update local state
        setUsers(prevUsers => 
          prevUsers.map(user => 
            user.uni_id === userId ? { ...user, is_verified: isVerified } : user
          )
        );
        
        // Refresh statistics
        fetchStatistics();
        
        toast({
          title: 'Verification Updated',
          description: `User verification changed to ${isVerified ? 'verified' : 'unverified'}`,
        });
      }
    } catch (err) {
      console.error('Error updating user verification:', err);
      toast({
        title: 'Error',
        description: 'Failed to update user verification',
        variant: 'destructive',
      });
    }
  };

  // Refresh data
  const handleRefresh = () => {
    fetchUsers();
    fetchStatistics();
  };

  // Fetch data when component mounts or filters change
  useEffect(() => {
    fetchUsers();
  }, [currentPage, searchTerm, filterStatus, filterVerified]);

  useEffect(() => {
    fetchStatistics();
  }, []);

  return (
    <AdminGuard>
      <AdminLayout
        title="User Management"
        headerRight={
          <>
            <div className="hidden text-sm text-text-muted md:block">
              Last updated: {new Date().toLocaleString()}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={loading}
              className="flex items-center gap-2"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button className="gap-2 bg-brand hover:bg-brand-hover text-white">
              <UserPlus className="h-4 w-4" />
              <span className="hidden sm:inline">Add New User</span>
              <span className="sm:hidden">Add</span>
            </Button>
          </>
        }
      >
          {/* Statistics Cards */}
          <div className="p-6 bg-surface border-b border-border/50">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              {/* Total Users */}
              <Card className="border-border/50">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-text-muted">Total Users</p>
                      <div className="h-8 flex items-center">
                        {statsLoading ? (
                          <div className="animate-pulse bg-gray-300 h-6 w-16 rounded"></div>
                        ) : (
                          <p className="text-2xl font-bold text-blue-500">
                            {statistics?.total_users || 0}
                          </p>
                        )}
                      </div>
                      <p className="text-xs text-text-muted">
                        {statistics?.recent_registrations_24h || 0} new today
                      </p>
                    </div>
                    <div className="p-3 bg-blue-500/10 rounded-lg">
                      <Users className="w-6 h-6 text-blue-500" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Active Users */}
              <Card className="border-border/50">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-text-muted">Active Users</p>
                      <div className="h-8 flex items-center">
                        {statsLoading ? (
                          <div className="animate-pulse bg-gray-300 h-6 w-16 rounded"></div>
                        ) : (
                          <p className="text-2xl font-bold text-green-500">
                            {statistics?.active_users || 0}
                          </p>
                        )}
                      </div>
                      <p className="text-xs text-text-muted">
                        {statistics?.active_rate || 0}% of total
                      </p>
                    </div>
                    <div className="p-3 bg-green-500/10 rounded-lg">
                      <CheckCircle className="w-6 h-6 text-green-500" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Suspended Users */}
              <Card className="border-border/50">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-text-muted">Suspended Users</p>
                      <div className="h-8 flex items-center">
                        {statsLoading ? (
                          <div className="animate-pulse bg-gray-300 h-6 w-16 rounded"></div>
                        ) : (
                          <p className="text-2xl font-bold text-red-500">
                            {statistics?.suspended_users || 0}
                          </p>
                        )}
                      </div>
                      <p className="text-xs text-text-muted">
                        {statistics?.total_users && statistics?.suspended_users 
                          ? Math.round((statistics.suspended_users / statistics.total_users) * 100)
                          : 0}% of total
                      </p>
                    </div>
                    <div className="p-3 bg-red-500/10 rounded-lg">
                      <XCircle className="w-6 h-6 text-red-500" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Verified Users */}
              <Card className="border-border/50">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-text-muted">Verified Users</p>
                      <div className="h-8 flex items-center">
                        {statsLoading ? (
                          <div className="animate-pulse bg-gray-300 h-6 w-16 rounded"></div>
                        ) : (
                          <p className="text-2xl font-bold text-purple-500">
                            {statistics?.verified_users || 0}
                          </p>
                        )}
                      </div>
                      <p className="text-xs text-text-muted">
                        {statistics?.verification_rate || 0}% verification rate
                      </p>
                    </div>
                    <div className="p-3 bg-purple-500/10 rounded-lg">
                      <Shield className="w-6 h-6 text-purple-500" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Filters */}
          <div className="p-6 bg-surface border-b border-border/50">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                <Input
                  placeholder="Search users by name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 bg-bg border-border/50"
                />
              </div>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-[180px] bg-bg border-border/50">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="suspended">Suspended</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterVerified} onValueChange={setFilterVerified}>
                <SelectTrigger className="w-[180px] bg-bg border-border/50">
                  <SelectValue placeholder="Filter by verification" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Verification</SelectItem>
                  <SelectItem value="true">Verified</SelectItem>
                  <SelectItem value="false">Unverified</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Users Table */}
          <div className="p-6">
            <Card className="border-border/50">
              <CardHeader>
                <CardTitle>Users ({pagination.total})</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border/50 bg-surface">
                        <th className="text-left py-4 px-6 text-sm font-medium text-text-muted">User</th>
                        <th className="text-left py-4 px-6 text-sm font-medium text-text-muted">Status</th>
                        <th className="text-left py-4 px-6 text-sm font-medium text-text-muted">Verification</th>
                        <th className="text-left py-4 px-6 text-sm font-medium text-text-muted">Balance</th>
                        <th className="text-left py-4 px-6 text-sm font-medium text-text-muted">Deposits</th>
                        <th className="text-left py-4 px-6 text-sm font-medium text-text-muted">Withdrawals</th>
                        <th className="text-left py-4 px-6 text-sm font-medium text-text-muted">Registered</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        [...Array(5)].map((_, i) => (
                          <tr key={i} className="border-b border-border/30">
                            <td className="py-4 px-6">
                              <div className="animate-pulse bg-gray-300 h-4 w-32 rounded"></div>
                            </td>
                            <td className="py-4 px-6">
                              <div className="animate-pulse bg-gray-300 h-8 w-32 rounded"></div>
                            </td>
                            <td className="py-4 px-6">
                              <div className="animate-pulse bg-gray-300 h-8 w-32 rounded"></div>
                            </td>
                            <td className="py-4 px-6">
                              <div className="animate-pulse bg-gray-300 h-4 w-20 rounded"></div>
                            </td>
                            <td className="py-4 px-6">
                              <div className="animate-pulse bg-gray-300 h-4 w-20 rounded"></div>
                            </td>
                            <td className="py-4 px-6">
                              <div className="animate-pulse bg-gray-300 h-4 w-20 rounded"></div>
                            </td>
                            <td className="py-4 px-6">
                              <div className="animate-pulse bg-gray-300 h-4 w-24 rounded"></div>
                            </td>
                          </tr>
                        ))
                      ) : error ? (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-red-500">
                            Error: {error}
                          </td>
                        </tr>
                      ) : users.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-text-muted">
                            No users found
                          </td>
                        </tr>
                      ) : (
                        users.map((user) => (
                          <motion.tr 
                            key={user.uni_id}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="border-b border-border/30 hover:bg-surface/50 transition-colors"
                          >
                          <td className="py-4 px-6">
                              <div className="flex items-center gap-3">
                                <AdminUserAvatar
                                  name={user.name}
                                  imageUrl={user.profile_image || user.avatar_url}
                                />
                                <div>
                                  <p className="font-medium text-text">{user.name}</p>
                                  <p className="text-sm text-text-muted">{user.email}</p>
                                  <p className="text-xs text-text-muted">ID: {user.uni_id}</p>
                                </div>
                            </div>
                          </td>
                          <td className="py-4 px-6">
                              <Select value={user.status} onValueChange={(value) => updateUserStatus(user.uni_id, value as 'active' | 'suspended')}>
                                <SelectTrigger className="w-32 bg-bg border-border/50">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="suspended">Suspended</SelectItem>
                  </SelectContent>
                </Select>
                            </td>
                            <td className="py-4 px-6">
                              <Select value={user.is_verified ? 'verified' : 'unverified'} onValueChange={(value) => updateUserVerification(user.uni_id, value === 'verified')}>
                                <SelectTrigger className="w-32 bg-bg border-border/50">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="verified">Verified</SelectItem>
                                  <SelectItem value="unverified">Unverified</SelectItem>
                                </SelectContent>
                              </Select>
                            </td>
                            <td className="py-4 px-6">
                              <p className="font-medium tabular-nums text-text">
                                {formatDisplayNumber(numThb(user.balance_thb))} THB
                              </p>
                            </td>
                            <td className="py-4 px-6">
                              <p className="font-medium tabular-nums text-green-500">
                                {formatDisplayNumber(numThb(user.total_deposits_thb))} THB
                              </p>
                            </td>
                            <td className="py-4 px-6">
                              <p className="font-medium tabular-nums text-red-500">
                                {formatDisplayNumber(numThb(user.total_withdrawals_thb))} THB
                              </p>
                            </td>
                            <td className="py-4 px-6">
                              <p className="text-sm text-text-muted">
                                {format(new Date(user.created_at), 'MMM dd, yyyy')}
                              </p>
                              <p className="text-xs text-text-muted">
                                {format(new Date(user.created_at), 'HH:mm')}
                              </p>
                            </td>
                          </motion.tr>
                        ))
                      )}
                    </tbody>
                  </table>
            </div>
                
                {/* Pagination */}
                {pagination.last_page > 1 && (
                  <div className="flex items-center justify-between px-6 py-4 border-t border-border/50">
                    <div className="text-sm text-text-muted">
                      Showing {pagination.from}-{pagination.to} of {pagination.total} users
                    </div>
                    <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                        size="sm"
                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                        disabled={currentPage === 1}
                      >
                        Previous
              </Button>
                      <span className="text-sm text-text-muted">
                        Page {pagination.current_page} of {pagination.last_page}
                      </span>
              <Button 
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(prev => Math.min(pagination.last_page, prev + 1))}
                        disabled={currentPage === pagination.last_page}
                      >
                        Next
              </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
      </AdminLayout>
    </AdminGuard>
  );
}