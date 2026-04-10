import { useEffect, useState } from 'react';
import { paymentMethodAPI } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { formatDefaultPaymentMethodLabel, type PaymentMethodLike } from '@/lib/utils';

/**
 * Resolves the default payment method (or first method) for display in header / profile.
 */
export function useDefaultPaymentMethodLabel() {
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
        setLabel(def ? formatDefaultPaymentMethodLabel(def) : '');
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
