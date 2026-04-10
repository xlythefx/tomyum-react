import { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Building2, Loader2, Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { PinInput } from '@/components/shared/PinInput';
import { AuthGuard } from '@/components/guards/AuthGuard';
import { WalletLayout } from '@/components/layouts/WalletLayout';
import { withdrawalAPI, authAPI } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { toast } from '@/hooks/use-toast';
import { clampPromptPayDigits, cn } from '@/lib/utils';
import type { WithdrawDraftState, WithdrawSuccessSnapshot } from '@/types/withdrawal';
import dragonIcon from '@/assets/dragon-icon.png';

function formatThb(n: number) {
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function WithdrawConfirm() {
  const navigate = useNavigate();
  const location = useLocation();
  const { token, user, setAuth } = useAuthStore();
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);

  const draft = (location.state as { withdrawDraft?: WithdrawDraftState } | null)?.withdrawDraft ?? null;

  const prevLen = useRef(0);
  const submitInFlight = useRef(false);

  useEffect(() => {
    if (!draft) {
      navigate('/withdraw', { replace: true });
    }
  }, [draft, navigate]);

  const submitWithdraw = useCallback(
    async (digits: string) => {
      if (!draft || digits.length !== 6 || submitInFlight.current) return;
      submitInFlight.current = true;
      setLoading(true);
      try {
        const res = await withdrawalAPI.create({
          amount_thb: draft.amount_thb,
          payment_method_id: draft.payment_method_id,
          bank_code: draft.bank_code,
          promptpay_id: draft.promptpay_id ? clampPromptPayDigits(draft.promptpay_id) : undefined,
          pin: digits,
        });

        if (!res.success || !res.data) {
          const detail = [res.error, res.xid ? `Ref: ${res.xid}` : ''].filter(Boolean).join(' — ');
          toast({
            title: 'Withdrawal failed',
            description: detail || 'Could not complete withdrawal.',
            variant: 'destructive',
          });
          setPin('');
          return;
        }

        if (token && user) {
          try {
            const profile = await authAPI.profile();
            if (profile?.success && profile.user) {
              const u = profile.user;
              setAuth(token, {
                ...user,
                uni_id: u.uni_id,
                email: u.email,
                name: u.name,
                status: u.status,
                balance_thb: String(u.balance_thb ?? ''),
                profile_image: u.profile_image,
                date_registered: u.date_registered,
                is_verified: u.is_verified,
                bio: u.bio,
                wallet_pin_set: u.wallet_pin_set,
              });
            }
          } catch {
            /* optional */
          }
        }

        const snapshot: WithdrawSuccessSnapshot = {
          merchant_order_id: res.data.merchant_order_id,
          amount_thb: res.data.amount_thb,
          fee_thb: res.data.fee_thb,
          total_debit_thb: res.data.total_debit_thb,
          destination_label: draft.destination_label,
          destination_detail: draft.destination_detail,
        };

        navigate('/withdraw', {
          replace: true,
          state: { withdrawalSuccess: snapshot },
        });
      } catch (err: unknown) {
        const e = err as { response?: { data?: { error?: string; message?: string } } };
        const msg =
          e?.response?.data?.error ||
          e?.response?.data?.message ||
          (err instanceof Error ? err.message : null) ||
          'Failed to send withdrawal. Please try again.';
        toast({ title: 'Transaction failed', description: msg, variant: 'destructive' });
        setPin('');
      } finally {
        submitInFlight.current = false;
        setLoading(false);
      }
    },
    [draft, navigate, setAuth, token, user]
  );

  useEffect(() => {
    const digits = pin.replace(/\D/g, '');
    const len = digits.length;
    if (len === 6 && prevLen.current !== 6 && !loading) {
      void submitWithdraw(digits);
    }
    prevLen.current = len;
  }, [pin, loading, submitWithdraw]);

  if (!draft) {
    return null;
  }

  const MethodIcon = draft.method_type === 'promptpay' ? Smartphone : Building2;

  return (
    <AuthGuard>
      <WalletLayout title="Confirm withdrawal" backTo="/withdraw">
        <main className="relative min-h-[calc(100vh-8rem)] px-4 py-6 pb-28 md:pb-10">
          <div
            className={cn(
              'pointer-events-none absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-brand/30 via-brand/5 to-transparent',
              'dark:from-brand/20'
            )}
            aria-hidden
          />
          <div className="pointer-events-none absolute inset-x-8 top-12 h-40 rounded-full bg-brand/15 blur-3xl" aria-hidden />

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative mx-auto max-w-lg"
          >
            <div className="mb-8 flex flex-col items-center text-center">
              <motion.div
                className="relative mb-5 flex h-28 w-28 items-center justify-center rounded-3xl bg-brand/15 ring-1 ring-brand/30 shadow-lg shadow-brand/10"
                animate={{ y: [0, -5, 0] }}
                transition={{ duration: 3.2, ease: 'easeInOut', repeat: Infinity }}
              >
                <img
                  src={dragonIcon}
                  alt=""
                  className="h-20 w-20 object-contain drop-shadow-[0_8px_28px_rgba(249,115,22,0.4)]"
                />
              </motion.div>
              <h1 className="text-2xl font-bold tracking-tight text-text">Authorize withdrawal</h1>
              <p className="mt-2 max-w-sm text-sm text-text-muted">
                Enter your 6-digit wallet PIN. We&apos;ll submit your payout request securely.
              </p>
            </div>

            <div className="mb-8 space-y-3 rounded-2xl border border-border/60 bg-surface/90 p-5 shadow-xl backdrop-blur-sm">
              <div className="flex items-center gap-2 border-b border-border/50 pb-3">
                <MethodIcon className="h-5 w-5 text-brand" aria-hidden />
                <span className="text-sm font-semibold text-text">Summary</span>
              </div>
              <div className="flex justify-between gap-3 text-sm">
                <span className="text-text-muted">Sending</span>
                <span className="font-semibold tabular-nums text-text">{formatThb(draft.amount_thb)} THB</span>
              </div>
              <div className="flex justify-between gap-3 text-sm">
                <span className="text-text-muted">To</span>
                <span className="max-w-[55%] text-right font-medium text-text">{draft.destination_label}</span>
              </div>
              <div className="flex justify-between gap-3 text-sm">
                <span className="text-text-muted">Details</span>
                <span className="max-w-[55%] break-all text-right text-xs text-text">{draft.destination_detail}</span>
              </div>
              <div className="flex justify-between gap-3 text-sm">
                <span className="text-text-muted">Network fee</span>
                <span className="tabular-nums text-text">{formatThb(draft.fee_thb)} THB</span>
              </div>
              <div className="h-px bg-border/70" />
              <div className="flex justify-between gap-3 text-base font-semibold">
                <span>Total deducted</span>
                <span className="tabular-nums text-text">{formatThb(draft.total_debit_thb)} THB</span>
              </div>
            </div>

            <div className="relative rounded-2xl border border-border/60 bg-gradient-to-b from-surface to-bg p-6 shadow-inner">
              {loading && (
                <div
                  className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 rounded-2xl bg-bg/80 backdrop-blur-sm"
                  role="status"
                  aria-live="polite"
                >
                  <Loader2 className="h-10 w-10 animate-spin text-brand" />
                  <p className="text-sm font-medium text-text">Processing withdrawal…</p>
                </div>
              )}

              <Label className="text-text">Wallet PIN</Label>
              <p className="mt-1 text-xs text-text-muted">Auto-submits when all 6 digits are entered.</p>
              <div className="mt-4">
                <PinInput value={pin} onChange={setPin} disabled={loading} autoFocus />
              </div>
              <Button
                type="button"
                variant="outline"
                className="mt-6 w-full"
                disabled={loading}
                onClick={() => navigate('/withdraw')}
              >
                Back to edit
              </Button>
            </div>
          </motion.div>
        </main>
      </WalletLayout>
    </AuthGuard>
  );
}
