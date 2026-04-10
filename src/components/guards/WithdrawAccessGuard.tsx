import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { fetchPublicSystemSettings } from '@/lib/publicSystemSettings';

/**
 * Ensures `withdrawals_enabled` is true before showing withdraw flows.
 * When disabled in system_settings, redirects to /withdrawals-suspended.
 */
export function WithdrawAccessGuard({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const [allowed, setAllowed] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const s = await fetchPublicSystemSettings();
        if (cancelled) return;
        if (!s.withdrawals_enabled) {
          navigate('/withdrawals-suspended', { replace: true });
          return;
        }
        setAllowed(true);
      } catch {
        if (!cancelled) {
          setAllowed(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  if (allowed === null) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center" aria-busy="true" aria-label="Loading">
        <Loader2 className="h-9 w-9 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return <>{children}</>;
}
