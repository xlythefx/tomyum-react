import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PinInput } from '@/components/shared/PinInput';
import { AuthLayout } from '@/components/layouts/AuthLayout';
import { useAuthStore } from '@/store/authStore';
import { authAPI } from '@/lib/api';
import { setWalletPinUnlocked } from '@/lib/pinSession';

export default function EnterPin() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user, logout } = useAuthStore();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const from = (location.state as { from?: string } | null)?.from || '/dashboard';

  const prevPinDigitCount = useRef(0);
  const verifyInFlight = useRef(false);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { replace: true });
      return;
    }
    if (user && !user.wallet_pin_set) {
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, user, navigate, from]);

  const verifyPin = useCallback(
    async (digits: string) => {
      if (digits.length !== 6 || verifyInFlight.current) return;
      verifyInFlight.current = true;
      setError('');
      setLoading(true);
      try {
        const res = await authAPI.verifyWalletPin(digits);
        if (res?.success) {
          setWalletPinUnlocked();
          navigate(from, { replace: true });
        } else {
          setError(res?.message || 'Incorrect PIN.');
        }
      } catch (err: unknown) {
        const data = err as { response?: { data?: { message?: string } } };
        setError(data.response?.data?.message || 'Could not verify PIN.');
      } finally {
        verifyInFlight.current = false;
        setLoading(false);
      }
    },
    [from, navigate]
  );

  /** Auto-submit when the 6th digit is entered (no need to press Unlock). */
  useEffect(() => {
    const digits = pin.replace(/\D/g, '');
    const len = digits.length;
    if (len === 6 && prevPinDigitCount.current !== 6) {
      void verifyPin(digits);
    }
    prevPinDigitCount.current = len;
  }, [pin, verifyPin]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    const trimmed = pin.replace(/\D/g, '');
    if (trimmed.length !== 6) {
      setError('Enter your 6-digit wallet PIN.');
      return;
    }
    await verifyPin(trimmed);
  };

  if (!isAuthenticated) {
    return null;
  }

  return (
    <AuthLayout>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto w-full max-w-md rounded-2xl border border-border/50 bg-card/30 p-8 shadow-2xl backdrop-blur-lg"
      >
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
            <Lock className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-2xl font-bold">Enter wallet PIN</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Unlock your wallet for this session.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <PinInput value={pin} onChange={setPin} disabled={loading} autoFocus />

          {error && <p className="text-center text-sm text-destructive">{error}</p>}

          <Button type="submit" className="h-12 w-full bg-warning text-warning-foreground hover:bg-warning/90" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Verifying...
              </>
            ) : (
              'Unlock'
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="w-full text-muted-foreground"
            onClick={() => {
              logout();
              navigate('/login', { replace: true });
            }}
          >
            Sign out
          </Button>
        </form>
      </motion.div>
    </AuthLayout>
  );
}
