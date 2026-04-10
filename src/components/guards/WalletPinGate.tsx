import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { isWalletPinUnlocked } from '@/lib/pinSession';
import { authAPI } from '@/lib/api';

const PUBLIC_PREFIXES = [
  '/login',
  '/register',
  '/forgot-password',
  '/verify-email',
  '/enter-pin',
  '/maintenance',
  '/withdrawals-suspended',
];

/**
 * When auth exists and the user has a wallet PIN, require PIN entry each new browser session
 * (sessionStorage) before accessing the app.
 */
export function WalletPinGate({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const setAuth = useAuthStore((s) => s.setAuth);
  const [pinFieldSynced, setPinFieldSynced] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || !token || !user || pinFieldSynced) {
      return;
    }
    if (user.wallet_pin_set !== undefined) {
      setPinFieldSynced(true);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await authAPI.profile();
        if (cancelled || !res?.success || !res.user) {
          return;
        }
        const u = res.user;
        setAuth(token, {
          ...user,
          uni_id: u.uni_id,
          email: u.email,
          name: u.name,
          status: u.status,
          balance_thb: String(u.balance_thb ?? user.balance_thb ?? ''),
          profile_image: u.profile_image,
          date_registered: u.date_registered,
          is_verified: u.is_verified,
          bio: u.bio ?? user.bio,
          wallet_pin_set: u.wallet_pin_set,
        });
      } catch {
        /* ignore */
      } finally {
        if (!cancelled) setPinFieldSynced(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, token, user, pinFieldSynced, setAuth]);

  useEffect(() => {
    const path = location.pathname;

    if (!isAuthenticated || !user) {
      return;
    }

    if (!pinFieldSynced && user.wallet_pin_set === undefined) {
      return;
    }

    if (path.startsWith('/admin')) {
      return;
    }

    if (PUBLIC_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`))) {
      return;
    }

    if (!user.wallet_pin_set) {
      return;
    }

    if (isWalletPinUnlocked()) {
      return;
    }

    navigate('/enter-pin', { replace: true, state: { from: path } });
  }, [isAuthenticated, user, location.pathname, navigate, pinFieldSynced]);

  return <>{children}</>;
}
