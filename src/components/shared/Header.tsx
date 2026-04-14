import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import {
  ArrowUpRight,
  ArrowDownLeft,
  Building2,
  LogOut,
  User,
  Bell,
  Sun,
  Moon,
  LifeBuoy,
  Check,
  Lock,
  KeyRound,
  Hash,
  Mail,
  CreditCard,
  Trash2,
  Hourglass,
  CircleCheck,
  CircleX,
  Inbox,
  Ban,
  Pencil,
  History,
} from 'lucide-react';
import { clearWalletPinUnlocked } from '@/lib/pinSession';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '@/store/authStore';
import { useTheme } from '@/contexts/ThemeContext';
import { notificationAPI } from '@/lib/api';
import { formatNotificationDecimals } from '@/lib/utils';
import { useDefaultWithdrawalAccountLabel } from '@/hooks/useDefaultWithdrawalAccountLabel';

interface Notification {
  id: number;
  type: string;
  title: string;
  body: string | null;
  is_read: boolean;
  created_at: string;
}

const NOTIFICATION_TYPE_ICONS: Record<string, LucideIcon> = {
  login: KeyRound,
  password_change: Lock,
  pin_change: Hash,
  email_change: Mail,
  payment_method_added: CreditCard,
  payment_method_updated: Pencil,
  payment_method_removed: Trash2,
  deposit_request_created: Inbox,
  deposit_pending: Hourglass,
  deposit_completed: CircleCheck,
  deposit_failed: CircleX,
  deposit_canceled: Ban,
  withdrawal_pending: Hourglass,
  withdrawal_completed: CircleCheck,
  withdrawal_failed: CircleX,
};

function NotificationTypeIcon({ type }: { type: string }) {
  const Icon = NOTIFICATION_TYPE_ICONS[type] ?? Bell;
  return <Icon className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />;
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

export const Header = () => {
  const [showDropdown, setShowDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const { toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, isAuthenticated } = useAuthStore();
  const { label: defaultWithdrawalAccountLabel, loading: defaultWithdrawalAccountLoading } =
    useDefaultWithdrawalAccountLabel();

  const profileImageSrc = user?.profile_image || user?.avatar_url;

  useEffect(() => {
    if (!showDropdown) return;
    const onPointerDown = (e: PointerEvent) => {
      const el = profileMenuRef.current;
      if (el && !el.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [showDropdown]);

  useEffect(() => {
    if (!showNotifications) return;
    const onPointerDown = (e: PointerEvent) => {
      const el = notifRef.current;
      if (el && !el.contains(e.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [showNotifications]);

  const fetchUnreadCount = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await notificationAPI.getUnreadCount();
      setUnreadCount(res.unread_count ?? 0);
    } catch { /* silent */ }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30_000);
    return () => clearInterval(interval);
  }, [fetchUnreadCount]);

  const openNotifications = async () => {
    setShowNotifications((prev) => !prev);
    setShowDropdown(false);
    try {
      const res = await notificationAPI.getAll();
      setNotifications(res.data ?? []);
      setUnreadCount(res.unread_count ?? 0);
    } catch { /* silent */ }
  };

  const handleMarkRead = async (id: number) => {
    try {
      await notificationAPI.markRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch { /* silent */ }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationAPI.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch { /* silent */ }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleLockWallet = () => {
    clearWalletPinUnlocked();
    navigate('/enter-pin', { replace: true, state: { from: location.pathname } });
    setShowDropdown(false);
  };

  return (
    <header className="sticky top-0 z-[100] border-b border-border bg-surface/90 backdrop-blur-md pt-[env(safe-area-inset-top,0px)]">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        {/* Left side - Profile */}
        <div ref={profileMenuRef} className="relative z-[110] flex items-center">
          <button
            type="button"
            onClick={() => setShowDropdown(!showDropdown)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-bg p-[3px] shadow-sm transition-colors hover:bg-surface-hover dark:border-white/10 dark:bg-zinc-900/80"
            aria-label="Account menu"
          >
            {profileImageSrc ? (
              <img
                src={profileImageSrc}
                alt={user?.name || 'User'}
                className="h-full w-full rounded-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  const nextElement = e.currentTarget.nextElementSibling as HTMLElement;
                  if (nextElement) {
                    nextElement.style.display = 'flex';
                  }
                }}
              />
            ) : null}
            <div
              className={`flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-amber-500 text-sm font-bold text-white dark:from-orange-500 dark:to-yellow-500 ${profileImageSrc ? 'hidden' : ''}`}
            >
              {user?.name?.charAt(0) || 'U'}
            </div>
          </button>
          
          <AnimatePresence>
            {showDropdown && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="absolute left-0 top-12 z-[120] min-w-[200px] rounded-xl border border-border bg-surface p-2 shadow-lg"
              >
                <div className="mb-2 border-b border-border px-3 py-2">
                  <p className="text-sm font-medium text-text">{user?.email}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-text-muted">
                    {defaultWithdrawalAccountLoading
                      ? '…'
                      : defaultWithdrawalAccountLabel
                        ? `Default withdrawal account: ${defaultWithdrawalAccountLabel}`
                        : 'No withdrawal account added'}
                  </p>
                </div>
                
                <button
                  type="button"
                  onClick={() => {
                    navigate('/withdraw');
                    setShowDropdown(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-text transition-colors hover:bg-surface-hover"
                >
                  <ArrowUpRight className="w-4 h-4" />
                  <span className="text-sm">Withdraw</span>
                </button>
                
                <button
                  type="button"
                  onClick={() => {
                    navigate('/deposit');
                    setShowDropdown(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-text transition-colors hover:bg-surface-hover"
                >
                  <ArrowDownLeft className="w-4 h-4" />
                  <span className="text-sm">Deposit</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    navigate('/bank');
                    setShowDropdown(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-text transition-colors hover:bg-surface-hover"
                >
                  <Building2 className="h-4 w-4" />
                  <span className="text-sm">Payout Wallets</span>
                </button>
                
                <button 
                  type="button"
                  onClick={() => {
                    navigate('/profile');
                    setShowDropdown(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-text transition-colors hover:bg-surface-hover">
                  <User className="w-4 h-4" />
                  <span className="text-sm">Profile Settings</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowDropdown(false)}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-text transition-colors hover:bg-surface-hover"
                >
                  <LifeBuoy className="h-4 w-4" />
                  <span className="text-sm">Support</span>
                </button>

                {user?.wallet_pin_set ? (
                  <button
                    type="button"
                    onClick={handleLockWallet}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-text transition-colors hover:bg-surface-hover"
                  >
                    <Lock className="h-4 w-4" />
                    <span className="text-sm">Lock wallet</span>
                  </button>
                ) : null}
                
                <div className="mt-2 border-t border-border pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      handleLogout();
                      setShowDropdown(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-red-500 transition-colors hover:bg-red-500/10"
                  >
                    <LogOut className="w-4 h-4" />
                    <span className="text-sm">Logout wallet</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        
        {/* Center - Empty space */}
        <div className="flex-1 flex justify-center" />
        
        {/* Right side - Icons */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => navigate('/ledger-entries')}
            className="rounded-full p-2 text-text-muted transition-colors hover:bg-surface-hover hover:text-brand"
            aria-label="Transactions"
          >
            <History className="h-5 w-5" />
          </button>

          {/* Notifications */}
          <div ref={notifRef} className="relative">
            <button
              type="button"
              onClick={openNotifications}
              className="relative p-2 text-text-muted transition-colors hover:text-brand"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>

            <AnimatePresence>
              {showNotifications && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="absolute right-0 top-12 z-[120] w-80 rounded-xl border border-border bg-surface shadow-lg sm:w-96"
                >
                  {/* Header */}
                  <div className="flex items-center justify-between border-b border-border px-4 py-3">
                    <h3 className="text-sm font-semibold text-text">Notifications</h3>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="flex items-center gap-1 text-xs text-brand hover:underline"
                      >
                        <Check className="h-3 w-3" />
                        Mark all read
                      </button>
                    )}
                  </div>

                  {/* List */}
                  <div className="max-h-[400px] overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="px-4 py-10 text-center text-sm text-text-muted">
                        No notifications yet
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            if (!n.is_read) handleMarkRead(n.id);
                          }}
                          className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-hover ${
                            !n.is_read ? 'bg-brand/5' : ''
                          }`}
                        >
                          <NotificationTypeIcon type={n.type} />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <p className="truncate text-sm font-medium text-text">{n.title}</p>
                              {!n.is_read && (
                                <span className="h-2 w-2 flex-shrink-0 rounded-full bg-brand" />
                              )}
                            </div>
                            {n.body && (
                              <p className="mt-0.5 text-xs text-text-muted line-clamp-2">
                                {formatNotificationDecimals(n.body)}
                              </p>
                            )}
                            <p className="mt-1 text-[10px] text-text-muted/60">{timeAgo(n.created_at)}</p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          
          {/* Dark/Light Mode Toggle */}
          <button 
            type="button"
            onClick={toggleTheme}
            className="p-2 text-text-muted transition-colors hover:text-brand"
          >
            <Sun className="hidden h-5 w-5 dark:block" />
            <Moon className="h-5 w-5 dark:hidden" />
          </button>
        </div>
      </div>
    </header>
  );
};
