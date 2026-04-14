import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  Building2,
  Check,
  Smartphone,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { paymentMethodAPI } from '@/lib/api';
import { AuthGuard } from '@/components/guards/AuthGuard';
import { BottomNavigation } from '@/components/shared/BottomNavigation';
import { useIsMobile } from '@/hooks/use-mobile';
import { clampPromptPayDigits, cn, PROMPTPAY_MAX_DIGITS } from '@/lib/utils';
import {
  scanOrangeMetalBoxShadow,
  scanOrangeMetalGradient,
  METAL_SCAN_SHINE_DURATION_S,
  METAL_SCAN_SHINE_LOOP_S,
} from '@/components/ui/metalScanCircle';

/** When true, only PromptPay is allowed when adding a new account. */
const ADD_BANK_ACCOUNT_DISABLED = true;

const PRESET_BANK_NAMES = [
  'Bangkok Bank',
  'Kasikorn Bank',
  'Siam Commercial Bank',
  'Krung Thai Bank',
  'Bank of Ayudhya',
  'TMB Bank',
  'Kiatnakin Bank',
];

const ease = [0.22, 1, 0.36, 1] as const;

export default function AddPayoutAccount() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const reduceMotion = useReducedMotion();

  const [type, setType] = useState<'bank_account' | 'promptpay'>('promptpay');
  const [formData, setFormData] = useState({
    bankName: '',
    bankCode: '',
    accountNumber: '',
    accountName: '',
    promptPayId: '',
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async () => {
    if (ADD_BANK_ACCOUNT_DISABLED && type === 'bank_account') {
      toast({ title: 'Unavailable', description: 'Only PromptPay accounts can be added right now.', variant: 'destructive' });
      return;
    }

    if (type === 'bank_account' && (!formData.bankName || !formData.accountNumber || !formData.accountName)) {
      toast({ title: 'Missing info', description: 'Fill in all bank account details.', variant: 'destructive' });
      return;
    }
    if (type === 'promptpay' && !formData.promptPayId) {
      toast({ title: 'Missing info', description: 'Enter your PromptPay ID.', variant: 'destructive' });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        method_type: type,
        bank_name: type === 'bank_account' ? formData.bankName : undefined,
        bank_code: type === 'bank_account' ? formData.bankCode.trim() || undefined : undefined,
        account_number: type === 'bank_account' ? formData.accountNumber : undefined,
        account_holder_name: type === 'bank_account' ? formData.accountName : undefined,
        promptpay_id: type === 'promptpay' ? clampPromptPayDigits(formData.promptPayId) : undefined,
        is_default: false,
      };

      const response = await paymentMethodAPI.addPaymentMethod(payload);
      if (response.success) {
        toast({ title: 'Account added!', description: 'Your new payout account is ready.' });
        navigate('/bank', { state: { added: true } });
      }
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast({
        title: 'Error',
        description: err.response?.data?.message || 'Failed to add account. Try again.',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AuthGuard>
      <div className="relative min-h-screen bg-bg">
        {/* Ambient glow */}
        <div className="pointer-events-none fixed inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_90%_50%_at_50%_-10%,hsl(var(--brand)/0.16),transparent_52%)]" />
        </div>

        {/* Header */}
        <header className="sticky top-0 z-20 border-b border-border/60 bg-surface/80 pt-[env(safe-area-inset-top,0px)] backdrop-blur-xl">
          <div className="container mx-auto flex items-center gap-4 px-4 py-4">
            <button
              type="button"
              onClick={() => navigate('/bank')}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border/70 bg-bg transition-colors hover:bg-surface-hover"
              aria-label="Back"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="min-w-0 flex-1">
              <h1 className="text-xl font-bold tracking-tight text-text">Add payout account</h1>
              <p className="text-xs text-text-muted">Where your THB will be sent on withdrawal</p>
            </div>
          </div>
        </header>

        <main className="container mx-auto max-w-md px-4 py-8 pb-28 md:pb-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.42, ease }}
            className="space-y-5"
          >
            {/* Type picker */}
            <div className="overflow-hidden rounded-3xl border border-border/60 bg-surface p-5 shadow-xl shadow-black/10 ring-1 ring-border/40">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-orange-500/40 to-transparent" />
              <label className="mb-3 block text-sm font-semibold text-text">Account type</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={ADD_BANK_ACCOUNT_DISABLED}
                  onClick={() => { if (!ADD_BANK_ACCOUNT_DISABLED) setType('bank_account'); }}
                  className={cn(
                    'flex flex-col items-center gap-2 rounded-2xl border-2 p-4 transition-all',
                    ADD_BANK_ACCOUNT_DISABLED
                      ? 'cursor-not-allowed border-border/40 bg-bg/40 opacity-40'
                      : type === 'bank_account'
                        ? 'border-brand bg-brand/10'
                        : 'border-border hover:border-brand/50',
                  )}
                >
                  <Building2 className="h-6 w-6" />
                  <span className="text-sm font-medium">Bank Account</span>
                  {ADD_BANK_ACCOUNT_DISABLED && (
                    <span className="text-[10px] text-text-muted">Not available</span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setType('promptpay')}
                  className={cn(
                    'flex flex-col items-center gap-2 rounded-2xl border-2 p-4 transition-all',
                    type === 'promptpay'
                      ? 'border-brand bg-brand/10'
                      : 'border-border hover:border-brand/50',
                  )}
                >
                  <Smartphone className="h-6 w-6" />
                  <span className="text-sm font-medium">PromptPay</span>
                </button>
              </div>
            </div>

            {/* Form fields */}
            <motion.div
              key={type}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.3, ease }}
              className="relative overflow-hidden rounded-3xl border border-border/60 bg-surface p-5 shadow-xl shadow-black/10 ring-1 ring-border/40"
            >
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-orange-500/40 to-transparent" />

              {type === 'bank_account' ? (
                <div className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold">Bank name</label>
                    <select
                      value={formData.bankName}
                      onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                      className="w-full rounded-xl border border-border bg-bg px-4 py-3 outline-none transition-colors focus:border-brand"
                    >
                      <option value="">Select bank</option>
                      {PRESET_BANK_NAMES.map((b) => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold">Account number</label>
                    <input
                      type="text"
                      value={formData.accountNumber}
                      onChange={(e) => setFormData({ ...formData, accountNumber: e.target.value })}
                      placeholder="e.g. 123456789"
                      className="w-full rounded-xl border border-border bg-bg px-4 py-3 outline-none transition-colors focus:border-brand"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold">Account holder name</label>
                    <input
                      type="text"
                      value={formData.accountName}
                      onChange={(e) => setFormData({ ...formData, accountName: e.target.value })}
                      placeholder="Full name as on the account"
                      className="w-full rounded-xl border border-border bg-bg px-4 py-3 outline-none transition-colors focus:border-brand"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold">
                      Bank code <span className="font-normal text-text-muted">(optional)</span>
                    </label>
                    <input
                      type="text"
                      value={formData.bankCode}
                      onChange={(e) => setFormData({ ...formData, bankCode: e.target.value })}
                      placeholder="e.g. SCB, KBNK"
                      maxLength={32}
                      className="w-full rounded-xl border border-border bg-bg px-4 py-3 outline-none transition-colors focus:border-brand"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold">PromptPay ID</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={PROMPTPAY_MAX_DIGITS}
                      value={formData.promptPayId}
                      onChange={(e) =>
                        setFormData({ ...formData, promptPayId: clampPromptPayDigits(e.target.value) })
                      }
                      placeholder="Thai mobile or national ID"
                      className="w-full rounded-xl border border-border bg-bg px-4 py-3 text-lg font-semibold tracking-wide outline-none transition-colors focus:border-brand"
                    />
                    <p className="mt-1.5 text-xs text-text-muted">
                      Thai mobile number (10 digits) or national ID (13 digits) — digits only.
                    </p>
                  </div>
                </div>
              )}
            </motion.div>

            {/* Submit */}
            <div className="space-y-3 pt-1">
              <motion.button
                type="button"
                disabled={saving}
                onClick={handleSubmit}
                className={cn(
                  'relative flex w-full items-center justify-center gap-2.5 overflow-hidden rounded-2xl py-4 text-base font-semibold text-white',
                  'transition-[filter,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/55 focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                  saving ? 'cursor-not-allowed opacity-70' : 'hover:brightness-[1.06] active:scale-[0.99]',
                )}
                style={{
                  background: scanOrangeMetalGradient,
                  boxShadow: `${scanOrangeMetalBoxShadow}, 0 12px 36px rgba(234,88,12,0.38)`,
                }}
                whileTap={saving ? undefined : { scale: 0.985 }}
              >
                {!saving && !reduceMotion && (
                  <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl" aria-hidden>
                    <motion.span
                      className="absolute inset-y-[-15%] w-[48%] will-change-transform"
                      style={{
                        left: '-45%',
                        background:
                          'linear-gradient(95deg, transparent 0%, rgba(124,45,18,0.12) 28%, rgba(254,243,199,0.85) 46%, rgba(255,255,255,0.5) 50%, rgba(251,146,60,0.4) 54%, rgba(124,45,18,0.15) 72%, transparent 100%)',
                        filter: 'blur(0.35px)',
                      }}
                      animate={{ left: ['-45%', '145%'] }}
                      transition={{
                        duration: METAL_SCAN_SHINE_DURATION_S,
                        repeat: Infinity,
                        repeatDelay: Math.max(0, METAL_SCAN_SHINE_LOOP_S - METAL_SCAN_SHINE_DURATION_S),
                        ease: [0.2, 0.05, 0.15, 1],
                      }}
                    />
                  </span>
                )}
                {saving ? (
                  <span className="relative z-10 flex items-center gap-2">
                    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden>
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                    </svg>
                    Saving…
                  </span>
                ) : (
                  <span className="relative z-10 flex items-center gap-2">
                    <Check className="h-4 w-4" aria-hidden />
                    Save account
                  </span>
                )}
              </motion.button>

              <button
                type="button"
                onClick={() => navigate('/bank')}
                className="w-full rounded-2xl border border-border/80 bg-bg py-3.5 text-sm font-medium text-text-muted transition-colors hover:bg-surface-hover hover:text-text"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        </main>

        {isMobile && <BottomNavigation />}
      </div>
    </AuthGuard>
  );
}
