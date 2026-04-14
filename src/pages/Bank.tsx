import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  Building2,
  Smartphone,
  Plus,
  Check,
  X,
  ArrowLeft,
  Pencil,
  Star,
  Wallet,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { paymentMethodAPI } from '@/lib/api';
import { AuthGuard } from '@/components/guards/AuthGuard';
import { BottomNavigation } from '@/components/shared/BottomNavigation';
import { useIsMobile } from '@/hooks/use-mobile';
import { Skeleton } from '@/components/ui/Skeleton';
import { clampPromptPayDigits, cn, PROMPTPAY_MAX_DIGITS } from '@/lib/utils';
import {
  scanOrangeMetalBoxShadow,
  scanOrangeMetalGradient,
} from '@/components/ui/metalScanCircle';

interface PaymentMethod {
  id: number;
  method_type: 'bank_account' | 'promptpay';
  bank_name?: string;
  bank_code?: string | null;
  account_number?: string;
  account_holder_name?: string;
  promptpay_id?: string;
  is_default: boolean;
  status: string;
  created_at: string;
}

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

const listContainer = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.07, delayChildren: 0.04 },
  },
};

const listItem = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.38, ease } },
  exit: { opacity: 0, x: -16, transition: { duration: 0.22, ease } },
};

const Bank = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const reduceMotion = useReducedMotion();

  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingMethod, setEditingMethod] = useState<PaymentMethod | null>(null);
  const [editForm, setEditForm] = useState({
    bankName: '',
    bankCode: '',
    accountNumber: '',
    accountName: '',
    promptPayId: '',
  });

  const fetchPaymentMethods = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await paymentMethodAPI.getPaymentMethods();
      if (response.success) setPaymentMethods(response.data);
    } catch {
      toast({ title: 'Error', description: 'Failed to load withdrawal accounts', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchPaymentMethods();
  }, [fetchPaymentMethods]);

  // Refresh after returning from /bank/add
  useEffect(() => {
    const state = location.state as { added?: boolean } | null;
    if (state?.added) {
      fetchPaymentMethods();
      navigate('/bank', { replace: true, state: {} });
    }
  }, [location.state, fetchPaymentMethods, navigate]);

  const setDefaultMethod = async (id: number) => {
    try {
      await paymentMethodAPI.setDefaultPaymentMethod(id);
      await fetchPaymentMethods();
      toast({ title: 'Default updated', description: 'This account will receive future withdrawals.' });
    } catch {
      toast({ title: 'Error', description: 'Could not update default account', variant: 'destructive' });
    }
  };

  const openEdit = (method: PaymentMethod) => {
    setEditingMethod(method);
    setEditForm({
      bankName: method.bank_name || '',
      bankCode: method.bank_code || '',
      accountNumber: method.account_number || '',
      accountName: method.account_holder_name || '',
      promptPayId: clampPromptPayDigits(method.promptpay_id || ''),
    });
  };

  const closeEdit = () => {
    setEditingMethod(null);
    setEditForm({ bankName: '', bankCode: '', accountNumber: '', accountName: '', promptPayId: '' });
  };

  const handleUpdatePaymentMethod = async () => {
    if (!editingMethod) return;
    if (editingMethod.method_type === 'bank_account' && (!editForm.bankName || !editForm.accountNumber || !editForm.accountName)) {
      toast({ title: 'Error', description: 'Fill in all bank account details', variant: 'destructive' });
      return;
    }
    if (editingMethod.method_type === 'promptpay' && !editForm.promptPayId) {
      toast({ title: 'Error', description: 'Enter PromptPay ID', variant: 'destructive' });
      return;
    }

    try {
      const payload =
        editingMethod.method_type === 'bank_account'
          ? {
              method_type: 'bank_account' as const,
              bank_name: editForm.bankName,
              bank_code: editForm.bankCode.trim() || undefined,
              account_number: editForm.accountNumber,
              account_holder_name: editForm.accountName,
            }
          : {
              method_type: 'promptpay' as const,
              promptpay_id: clampPromptPayDigits(editForm.promptPayId),
            };

      const response = await paymentMethodAPI.updatePaymentMethod(editingMethod.id, payload);
      if (response.success) {
        await fetchPaymentMethods();
        closeEdit();
        toast({ title: 'Saved', description: 'Withdrawal account updated.' });
      }
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast({ title: 'Error', description: err.response?.data?.message || 'Failed to update', variant: 'destructive' });
    }
  };

  const removeMethod = async (id: number) => {
    try {
      await paymentMethodAPI.deletePaymentMethod(id);
      if (editingMethod?.id === id) closeEdit();
      await fetchPaymentMethods();
      toast({ title: 'Removed', description: 'Withdrawal account deleted.' });
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast({ title: 'Error', description: err.response?.data?.message || 'Failed to remove', variant: 'destructive' });
    }
  };

  const atLimit = paymentMethods.length >= 5;

  return (
    <AuthGuard>
      <div className="relative min-h-screen bg-bg">
        {/* Ambient background */}
        <div className="pointer-events-none fixed inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_90%_55%_at_50%_-15%,hsl(var(--brand)/0.14),transparent_52%)]" />
          <div className="absolute bottom-0 left-0 right-0 h-1/3 bg-gradient-to-t from-brand/[0.05] to-transparent" />
        </div>

        {/* Header */}
        <header className="sticky top-0 z-20 border-b border-border/60 bg-surface/80 pt-[env(safe-area-inset-top,0px)] backdrop-blur-xl">
          <div className="container mx-auto flex items-center gap-4 px-4 py-4">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border/70 bg-bg transition-colors hover:bg-surface-hover"
              aria-label="Back"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="min-w-0 flex-1">
              <h1 className="text-xl font-bold tracking-tight text-text">Payout Wallets</h1>
              <p className="text-xs text-text-muted">Where your THB lands when you withdraw</p>
            </div>
            <button
              type="button"
              disabled={atLimit}
              onClick={() => navigate('/bank/add')}
              className={cn(
                'relative flex items-center gap-2 overflow-hidden rounded-xl px-4 py-2.5 text-sm font-semibold text-white',
                'transition-[filter,transform] hover:brightness-[1.06] active:scale-[0.98]',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/55 focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                atLimit && 'cursor-not-allowed opacity-50',
              )}
              style={
                atLimit
                  ? { background: 'hsl(var(--muted))' }
                  : { background: scanOrangeMetalGradient, boxShadow: scanOrangeMetalBoxShadow }
              }
            >
              {!atLimit && !reduceMotion && (
                <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl" aria-hidden>
                  <motion.span
                    className="absolute inset-y-[-20%] w-[45%]"
                    style={{
                      left: '-45%',
                      background:
                        'linear-gradient(95deg, transparent 0%, rgba(254,243,199,0.8) 46%, rgba(255,255,255,0.45) 50%, rgba(251,146,60,0.35) 55%, transparent 100%)',
                      filter: 'blur(0.3px)',
                    }}
                    animate={{ left: ['-45%', '145%'] }}
                    transition={{ duration: 0.5, repeat: Infinity, repeatDelay: 2.5, ease: [0.2, 0.05, 0.15, 1] }}
                  />
                </span>
              )}
              <Plus className="h-4 w-4 shrink-0" aria-hidden />
              <span className="relative z-10">Add account</span>
            </button>
          </div>
        </header>

        <main className="container mx-auto max-w-xl px-4 py-8 pb-28 md:pb-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.45, ease }}
            className="space-y-4"
          >
            {/* Count bar */}
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-text-muted">
                {isLoading ? '…' : `${paymentMethods.length} / 5 accounts`}
              </p>
              <div className="flex gap-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <span
                    key={i}
                    className={cn(
                      'h-1.5 w-6 rounded-full transition-colors duration-500',
                      !isLoading && i < paymentMethods.length ? 'bg-brand' : 'bg-border',
                    )}
                  />
                ))}
              </div>
            </div>

            {/* Main card */}
            <div className="relative overflow-hidden rounded-3xl border border-border/60 bg-surface shadow-xl shadow-black/10 ring-1 ring-border/40">
              {/* Top accent line */}
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-orange-500/50 to-transparent" />
              <div
                className="pointer-events-none absolute inset-0 opacity-60"
                aria-hidden
                style={{
                  background:
                    'radial-gradient(ellipse 85% 55% at 50% -5%, rgba(251,146,60,0.1), transparent 55%)',
                }}
              />

              {isLoading ? (
                <div className="space-y-4 p-6">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="flex items-center gap-4 rounded-2xl border border-border/40 bg-bg/60 p-4">
                      <Skeleton className="h-12 w-12 shrink-0 rounded-full" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-32 rounded" />
                        <Skeleton className="h-3 w-24 rounded" />
                      </div>
                      <Skeleton className="h-8 w-16 rounded-lg" />
                    </div>
                  ))}
                </div>
              ) : paymentMethods.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-4 px-6 py-16 text-center">
                  <motion.div
                    className="flex h-20 w-20 items-center justify-center rounded-3xl ring-1 ring-border/50"
                    style={{ background: scanOrangeMetalGradient, boxShadow: '0 8px 32px rgba(234,88,12,0.3)' }}
                    animate={reduceMotion ? undefined : { y: [0, -6, 0] }}
                    transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
                  >
                    <Wallet className="h-9 w-9 text-white drop-shadow" />
                  </motion.div>
                  <div>
                    <p className="font-semibold text-text">No payout accounts yet</p>
                    <p className="mt-1 text-sm text-text-muted">Add a PromptPay number to receive withdrawals</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/bank/add')}
                    className="mt-1 text-sm font-semibold text-brand underline-offset-2 hover:underline"
                  >
                    Add your first account →
                  </button>
                </div>
              ) : (
                <motion.ul
                  className="divide-y divide-border/40 p-4"
                  variants={listContainer}
                  initial="hidden"
                  animate="show"
                >
                  <AnimatePresence mode="popLayout">
                    {paymentMethods.map((method) => (
                      <motion.li
                        key={method.id}
                        variants={listItem}
                        exit="exit"
                        layout
                        className="py-1 first:pt-0 last:pb-0"
                      >
                        <div
                          className={cn(
                            'group relative flex items-center gap-4 overflow-hidden rounded-2xl p-4 transition-colors',
                            method.is_default
                              ? 'bg-gradient-to-br from-orange-500/10 via-bg to-bg ring-1 ring-orange-500/30'
                              : 'bg-bg/60 hover:bg-surface-hover',
                          )}
                        >
                          {/* Shine on default */}
                          {method.is_default && !reduceMotion && (
                            <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl" aria-hidden>
                              <motion.span
                                className="absolute inset-y-[-20%] w-[40%]"
                                style={{
                                  left: '-40%',
                                  background:
                                    'linear-gradient(95deg, transparent 0%, rgba(254,243,199,0.35) 45%, rgba(255,255,255,0.22) 50%, transparent 100%)',
                                }}
                                animate={{ left: ['-40%', '140%'] }}
                                transition={{ duration: 0.55, repeat: Infinity, repeatDelay: 4, ease: [0.2, 0.05, 0.15, 1] }}
                              />
                            </span>
                          )}

                          {/* Icon */}
                          <div
                            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full ring-1"
                            style={
                              method.is_default
                                ? {
                                    background: scanOrangeMetalGradient,
                                    boxShadow: '0 4px 14px rgba(234,88,12,0.35)',
                                  }
                                : undefined
                            }
                          >
                            {method.method_type === 'bank_account' ? (
                              <Building2
                                className={cn('h-5 w-5', method.is_default ? 'text-white' : 'text-brand')}
                              />
                            ) : (
                              <Smartphone
                                className={cn('h-5 w-5', method.is_default ? 'text-white' : 'text-brand')}
                              />
                            )}
                          </div>

                          {/* Info */}
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-text">
                                {method.method_type === 'bank_account' ? method.bank_name : 'PromptPay'}
                              </span>
                              {method.is_default && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-brand/15 px-2 py-0.5 text-[11px] font-semibold text-brand ring-1 ring-brand/25">
                                  <Star className="h-2.5 w-2.5 fill-current" aria-hidden /> Default
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 truncate text-sm text-text-muted">
                              {method.method_type === 'bank_account'
                                ? `****${method.account_number?.slice(-4)} · ${method.account_holder_name}`
                                : method.promptpay_id}
                            </p>
                          </div>

                          {/* Actions */}
                          <div className="flex shrink-0 items-center gap-1">
                            {!method.is_default && (
                              <button
                                type="button"
                                onClick={() => setDefaultMethod(method.id)}
                                className="hidden rounded-lg px-2.5 py-1.5 text-xs font-medium text-text-muted transition-colors hover:bg-brand/10 hover:text-brand group-hover:flex"
                              >
                                Set default
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openEdit(method)}
                              className="rounded-lg p-1.5 text-text-muted transition-colors hover:bg-surface-hover hover:text-brand"
                              aria-label="Edit"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeMethod(method.id)}
                              className="rounded-lg p-1.5 text-text-muted transition-colors hover:bg-red-500/10 hover:text-red-500"
                              aria-label="Remove"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </motion.ul>
              )}
            </div>

            {/* Edit drawer */}
            <AnimatePresence>
              {editingMethod && (
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  transition={{ duration: reduceMotion ? 0 : 0.32, ease }}
                  className="relative overflow-hidden rounded-3xl border border-border/60 bg-surface p-6 shadow-xl shadow-black/10 ring-1 ring-border/40"
                >
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-orange-500/40 to-transparent" />
                  <h3 className="mb-1 text-base font-semibold text-text">Edit account</h3>
                  <p className="mb-5 text-sm text-text-muted">
                    {editingMethod.method_type === 'bank_account' ? 'Bank account' : 'PromptPay'} — to switch type, add a
                    new account instead.
                  </p>

                  <div className="space-y-4">
                    {editingMethod.method_type === 'bank_account' ? (
                      <>
                        <div>
                          <label className="mb-1.5 block text-sm font-medium">Bank name</label>
                          <select
                            value={editForm.bankName}
                            onChange={(e) => setEditForm({ ...editForm, bankName: e.target.value })}
                            className="w-full rounded-xl border border-border bg-bg px-4 py-3 outline-none transition-colors focus:border-brand"
                          >
                            <option value="">Select bank</option>
                            {PRESET_BANK_NAMES.map((b) => (
                              <option key={b} value={b}>{b}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="mb-1.5 block text-sm font-medium">Account number</label>
                          <input
                            type="text"
                            value={editForm.accountNumber}
                            onChange={(e) => setEditForm({ ...editForm, accountNumber: e.target.value })}
                            className="w-full rounded-xl border border-border bg-bg px-4 py-3 outline-none transition-colors focus:border-brand"
                          />
                        </div>
                        <div>
                          <label className="mb-1.5 block text-sm font-medium">Account holder name</label>
                          <input
                            type="text"
                            value={editForm.accountName}
                            onChange={(e) => setEditForm({ ...editForm, accountName: e.target.value })}
                            className="w-full rounded-xl border border-border bg-bg px-4 py-3 outline-none transition-colors focus:border-brand"
                          />
                        </div>
                      </>
                    ) : (
                      <div>
                        <label className="mb-1.5 block text-sm font-medium">PromptPay ID</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          autoComplete="off"
                          maxLength={PROMPTPAY_MAX_DIGITS}
                          value={editForm.promptPayId}
                          onChange={(e) =>
                            setEditForm({ ...editForm, promptPayId: clampPromptPayDigits(e.target.value) })
                          }
                          className="w-full rounded-xl border border-border bg-bg px-4 py-3 outline-none transition-colors focus:border-brand"
                        />
                        <p className="mt-1.5 text-xs text-text-muted">Mobile (10 digits) or national ID (13 digits).</p>
                      </div>
                    )}

                    <div className="flex gap-3 pt-2">
                      <button
                        type="button"
                        onClick={handleUpdatePaymentMethod}
                        className="relative flex flex-1 items-center justify-center gap-2 overflow-hidden rounded-xl py-3 text-sm font-semibold text-white"
                        style={{
                          background: scanOrangeMetalGradient,
                          boxShadow: `${scanOrangeMetalBoxShadow}, 0 6px 20px rgba(234,88,12,0.3)`,
                        }}
                      >
                        <Check className="h-4 w-4" aria-hidden />
                        Save changes
                      </button>
                      <button
                        type="button"
                        onClick={closeEdit}
                        className="flex-1 rounded-xl border border-border/80 bg-bg py-3 text-sm transition-colors hover:bg-surface-hover"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </main>

        {isMobile && <BottomNavigation />}
      </div>
    </AuthGuard>
  );
};

export default Bank;
