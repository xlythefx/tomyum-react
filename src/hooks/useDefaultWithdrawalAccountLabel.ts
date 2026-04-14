import { useEffect, useState } from 'react';
import { paymentMethodAPI } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { formatDefaultWithdrawalAccountLabel, type PaymentMethodLike } from '@/lib/utils';

/**
 * Resolves the default withdrawal account (or first saved account) for header / profile.
 * API still uses `payment_methods`; UI treats these as payout destinations, not generic “payments”.
 */
export function useDefaultWithdrawalAccountLabel() {
  const { isAuthenticated } = useAuthStore();
  const [label, setLabel] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) {
      setLabel('');
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const response = await paymentMethodAPI.getPaymentMethods();
        if (cancelled) return;
        if (!response?.success || !Array.isArray(response.data)) {
          setLabel('');
          return;
        }
        const list = response.data as PaymentMethodLike[];
        const def = list.find((m) => m.is_default) ?? list[0];
        setLabel(def ? formatDefaultWithdrawalAccountLabel(def) : '');
      } catch {
        if (!cancelled) setLabel('');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  return { label, loading };
}
