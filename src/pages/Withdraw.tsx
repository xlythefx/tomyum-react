import { useState, useEffect, useLayoutEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AlertTriangle, Building2, Smartphone } from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useAuthStore } from '@/store/authStore';
import { paymentMethodAPI, withdrawalAPI, authAPI } from '@/lib/api';
import { toast } from '@/hooks/use-toast';
import { clampPromptPayDigits, cn, PROMPTPAY_MAX_DIGITS } from '@/lib/utils';
import { AuthGuard } from '@/components/guards/AuthGuard';
import { WalletLayout } from '@/components/layouts/WalletLayout';
import { Skeleton } from '@/components/ui/Skeleton';
import { ThbAmountField } from '@/components/ui/ThbAmountField';
import {
  METAL_SCAN_SHINE_DURATION_S,
  METAL_SCAN_SHINE_LOOP_S,
  scanOrangeMetalBoxShadow,
  scanOrangeMetalGradient,
} from '@/components/ui/metalScanCircle';
import dragonIcon from '@/assets/dragon-icon.png';
import type { WithdrawDraftState, WithdrawSuccessSnapshot } from '@/types/withdrawal';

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

interface WithdrawalRules {
  withdrawals_enabled: boolean;
  fee_percent: number;
  min_amount_thb: number;
  max_amount_thb: number;
  payout_provider_configured: boolean;
}

function parseBalanceThb(balance: string | number | undefined | null): number {
  if (balance === undefined || balance === null) return 0;
  if (typeof balance === 'number') return Number.isFinite(balance) ? balance : 0;
  const n = parseFloat(String(balance).replace(/,/g, ''));
  return Number.isFinite(n) ? n : 0;
}

export default function Withdraw() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, token, setAuth } = useAuthStore();
  const [availableBalanceThb, setAvailableBalanceThb] = useState(() => parseBalanceThb(user?.balance_thb));
  const [balanceLoading, setBalanceLoading] = useState(true);
  const [amount, setAmount] = useState('');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [promptPayId, setPromptPayId] = useState('');
  const [payoutBankCode, setPayoutBankCode] = useState('');
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [isLoadingPaymentMethods, setIsLoadingPaymentMethods] = useState(true);
  const [withdrawalRules, setWithdrawalRules] = useState<WithdrawalRules | null>(null);
  const [rulesLoading, setRulesLoading] = useState(true);
  const [successModalOpen, setSuccessModalOpen] = useState(false);
  const [successSnapshot, setSuccessSnapshot] = useState<WithdrawSuccessSnapshot | null>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const loadRules = async () => {
      try {
        const res = await withdrawalAPI.getRules();
        if (res.success) {
          setWithdrawalRules({
            withdrawals_enabled: res.withdrawals_enabled,
            fee_percent: res.fee_percent,
            min_amount_thb: res.min_amount_thb,
            max_amount_thb: res.max_amount_thb,
            payout_provider_configured: res.payout_provider_configured,
          });
        }
      } catch {
        toast({
          title: 'Could not load withdrawal rules',
          description: 'Try again later.',
          variant: 'destructive',
        });
      } finally {
        setRulesLoading(false);
      }
    };
    loadRules();
  }, []);

  useEffect(() => {
    setAvailableBalanceThb(parseBalanceThb(user?.balance_thb));
  }, [user?.balance_thb]);

  /** Fresh balance from API — persisted auth store is often stale after deposits. */
  useEffect(() => {
    if (!token || !user?.uni_id) {
      setBalanceLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        setBalanceLoading(true);
        const res = await authAPI.profile();
        if (cancelled || !res?.success || !res.user) return;
        const u = res.user;
        const bal = parseBalanceThb(u.balance_thb as string | number | undefined);
        setAvailableBalanceThb(bal);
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
      } catch {
        /* keep balance from store */
      } finally {
        if (!cancelled) setBalanceLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, user?.uni_id]);

  /** Open success modal when returning from /withdraw/confirm with API result. */
  useLayoutEffect(() => {
    const st = location.state as { withdrawalSuccess?: WithdrawSuccessSnapshot } | undefined;
    if (!st?.withdrawalSuccess) return;
    setSuccessSnapshot(st.withdrawalSuccess);
    setSuccessModalOpen(true);
    navigate('.', { replace: true, state: {} });
  }, [location.key, navigate]);

  useEffect(() => {
    const fetchPaymentMethods = async () => {
      try {
        const paymentMethodsData = await paymentMethodAPI.getPaymentMethods();

        if (paymentMethodsData.success) {
          setPaymentMethods(paymentMethodsData.data);
        }
      } catch (error) {
        toast({
          title: 'Error',
          description: 'Failed to load withdrawal accounts',
          variant: 'destructive'
        });
      } finally {
        setIsLoadingPaymentMethods(false);
      }
    };
    fetchPaymentMethods();
  }, []);

  // After methods load: Scan-to-Pay deep link first; otherwise auto-select default (or first) method
  useEffect(() => {
    if (isLoadingPaymentMethods || paymentMethods.length === 0) return;

    const urlParams = new URLSearchParams(window.location.search);
    const promptpayParam = urlParams.get('promptpayId');
    const amountParam = urlParams.get('amount');

    const applyMethodFields = (method: PaymentMethod) => {
      setPayoutBankCode('');
      if (method.method_type === 'bank_account') {
        setAccountNumber(method.account_number || '');
        setAccountName(method.account_holder_name || '');
        setPromptPayId('');
      } else {
        setPromptPayId(clampPromptPayDigits(method.promptpay_id || ''));
        setAccountNumber('');
        setAccountName('');
      }
    };

    if (promptpayParam) {
      const id = clampPromptPayDigits(promptpayParam);
      const promptpayMethod = paymentMethods.find((m) => m.method_type === 'promptpay');
      if (promptpayMethod) {
        setSelectedPaymentMethod(promptpayMethod.id.toString());
        setPromptPayId(id);
      } else {
        setPromptPayId(id);
      }
      if (amountParam) setAmount(amountParam);
      window.history.replaceState({}, '', window.location.pathname);
      return;
    }

    if (amountParam) {
      setAmount(amountParam);
      window.history.replaceState({}, '', window.location.pathname);
    }

    if (selectedPaymentMethod) return;

    const def = paymentMethods.find((m) => m.is_default);
    const pick = def ?? paymentMethods[0];
    if (!pick) return;

    applyMethodFields(pick);
    setSelectedPaymentMethod(pick.id.toString());
  }, [isLoadingPaymentMethods, paymentMethods, selectedPaymentMethod]);

  const maxAmount = availableBalanceThb;
  const effectiveMaxThb =
    withdrawalRules !== null ? Math.min(maxAmount, withdrawalRules.max_amount_thb) : maxAmount;

  const applyWithdrawAmount = (value: string) => {
    if (value === '') {
      setAmount('');
      return;
    }

    const numValue = parseFloat(value);
    if (!Number.isFinite(numValue)) {
      setAmount('');
      return;
    }

    if (numValue > effectiveMaxThb) {
      toast({
        title: 'Error',
        description:
          effectiveMaxThb === maxAmount
            ? `Amount cannot exceed your balance of ฿${maxAmount.toFixed(2)}`
            : `Amount cannot exceed ฿${effectiveMaxThb.toFixed(2)} (balance or withdrawal limit)`,
        variant: 'destructive',
      });
      setAmount(effectiveMaxThb.toString());
      return;
    }

    if (numValue < 0) {
      toast({
        title: 'Error',
        description: 'Amount cannot be negative',
        variant: 'destructive',
      });
      setAmount('0');
      return;
    }

    setAmount(value);
  };

  const handlePaymentMethodChange = (methodId: string) => {
    setSelectedPaymentMethod(methodId);
    setPayoutBankCode('');

    if (methodId) {
      const method = paymentMethods.find(m => m.id.toString() === methodId);
      if (method) {
        if (method.method_type === 'bank_account') {
          setAccountNumber(method.account_number || '');
          setAccountName(method.account_holder_name || '');
          setPromptPayId('');
        } else if (method.method_type === 'promptpay') {
          setPromptPayId(clampPromptPayDigits(method.promptpay_id || ''));
          setAccountNumber('');
          setAccountName('');
        }
      }
    } else {
      // Clear all fields when no method is selected
      setAccountNumber('');
      setAccountName('');
      setPromptPayId('');
    }
  };

  const selectedMethod = paymentMethods.find(m => m.id.toString() === selectedPaymentMethod);

  const getFeePercent = () => withdrawalRules?.fee_percent ?? 5;

  const getFee = () => {
    const amountNum = parseFloat(amount);
    if (!Number.isFinite(amountNum) || amountNum <= 0) return 0;
    return Math.round(amountNum * (getFeePercent() / 100) * 100) / 100;
  };

  const getTotalAmount = () => {
    const amountNum = parseFloat(amount);
    if (!Number.isFinite(amountNum) || amountNum <= 0) return 0;
    return Math.round((amountNum + getFee()) * 100) / 100;
  };

  const handleSubmit = async () => {
    if (!user?.wallet_pin_set) {
      toast({
        title: 'Wallet PIN required',
        description: 'Set a 6-digit wallet PIN in your profile before withdrawing.',
        variant: 'destructive',
      });
      return;
    }

    if (withdrawalRules && !withdrawalRules.withdrawals_enabled) {
      toast({
        title: 'Withdrawals disabled',
        description: 'Withdrawals are turned off in system settings.',
        variant: 'destructive',
      });
      return;
    }
    if (withdrawalRules && !withdrawalRules.payout_provider_configured) {
      toast({
        title: 'Payout not configured',
        description: 'The server must have Sandbox5X API credentials (SANDBOX5X_*) set.',
        variant: 'destructive',
      });
      return;
    }

    if (!amount || parseFloat(amount) <= 0) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid amount",
        variant: "destructive",
      });
      return;
    }

    // Security: Double-check amount doesn't exceed balance
    const amountValue = parseFloat(amount);
    if (amountValue > maxAmount) {
      toast({
        title: "Error",
        description: `Amount cannot exceed your balance of ฿${maxAmount.toFixed(2)}`,
        variant: "destructive",
      });
      return;
    }

    if (withdrawalRules) {
      if (amountValue < withdrawalRules.min_amount_thb) {
        toast({
          title: 'Below minimum',
          description: `Minimum withdrawal is ฿${withdrawalRules.min_amount_thb.toFixed(2)}`,
          variant: 'destructive',
        });
        return;
      }
      if (amountValue > withdrawalRules.max_amount_thb) {
        toast({
          title: 'Above maximum',
          description: `Maximum withdrawal is ฿${withdrawalRules.max_amount_thb.toFixed(2)}`,
          variant: 'destructive',
        });
        return;
      }
    }

    if (!selectedPaymentMethod) {
      toast({
        title: 'Missing information',
        description: 'Select where to receive funds (withdrawal account)',
        variant: 'destructive',
      });
      return;
    }

    if (selectedMethod?.method_type === 'bank_account' && (!accountNumber || !accountName)) {
      toast({
        title: "Missing Information",
        description: "Please fill in all bank account details",
        variant: "destructive",
      });
      return;
    }

    if (selectedMethod?.method_type === 'promptpay' && !promptPayId) {
      toast({
        title: "Missing Information",
        description: "Please enter PromptPay ID",
        variant: "destructive",
      });
      return;
    }

    const fee = getFee();
    const destLabel =
      selectedMethod?.method_type === 'bank_account'
        ? selectedMethod.bank_name ?? 'Bank account'
        : 'PromptPay';
    const destDetail =
      selectedMethod?.method_type === 'bank_account'
        ? `${accountNumber}${accountName ? ` · ${accountName}` : ''}`
        : promptPayId;

    const draft: WithdrawDraftState = {
      amount_thb: amountValue,
      payment_method_id: parseInt(selectedPaymentMethod, 10),
      bank_code:
        selectedMethod?.method_type === 'bank_account'
          ? payoutBankCode.trim() || selectedMethod.bank_code || undefined
          : undefined,
      promptpay_id:
        selectedMethod?.method_type === 'promptpay' && promptPayId.trim() !== ''
          ? clampPromptPayDigits(promptPayId)
          : undefined,
      fee_thb: fee,
      total_debit_thb: getTotalAmount(),
      destination_label: destLabel,
      destination_detail: destDetail,
      method_type: selectedMethod!.method_type,
    };

    navigate('/withdraw/confirm', { state: { withdrawDraft: draft } });
  };

  const formatThb = (n: number) =>
    n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const handleAnotherWithdrawal = () => {
    setSuccessModalOpen(false);
    setSuccessSnapshot(null);
    setAmount('');
  };

  const reviewSubmitDisabled =
    !amount ||
    parseFloat(amount) <= 0 ||
    rulesLoading ||
    !user?.wallet_pin_set ||
    (withdrawalRules !== null && !withdrawalRules.withdrawals_enabled) ||
    (withdrawalRules !== null && !withdrawalRules.payout_provider_configured);
  const reviewSubmitActive = !reviewSubmitDisabled;

  return (
    <AuthGuard>
      <WalletLayout title="Withdraw Thai Baht" backTo="/dashboard">
      <main className="container mx-auto px-4 py-8 max-w-2xl pb-24 md:pb-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-surface rounded-2xl p-6 lg:p-8 border border-border/50"
        >
          <div className="space-y-6">
            {/* THB Balance Display */}
            <div className="relative overflow-hidden rounded-2xl border border-orange-500/25 bg-gradient-to-br from-orange-500/12 via-surface to-surface p-4 shadow-[0_8px_24px_rgba(234,88,12,0.14)]">
              <div
                className="pointer-events-none absolute inset-0 opacity-80"
                aria-hidden
                style={{
                  background:
                    'radial-gradient(ellipse 85% 75% at 8% -20%, rgba(251,146,60,0.2), transparent 55%)',
                }}
              />
              <div className="relative flex items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#c2410c]/90 to-[#7c2d12]/90 ring-1 ring-orange-400/35 shadow-[0_6px_20px_rgba(234,88,12,0.3)]">
                    <span className="text-xl font-bold text-orange-50">฿</span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-text-muted">Thai Baht</p>
                    <p className="text-lg font-semibold tracking-tight text-text">THB Wallet</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs font-medium uppercase tracking-wide text-text-muted">Available Balance</p>
                  <p className="text-lg font-semibold tabular-nums text-orange-950 dark:text-orange-100">
                    {balanceLoading ? (
                      <span className="text-text-muted">Loading…</span>
                    ) : (
                      `฿${maxAmount.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                    )}
                  </p>
                </div>
              </div>
            </div>

            {user && !user.wallet_pin_set && (
              <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-text">
                <p className="font-medium text-amber-700 dark:text-amber-200">Wallet PIN required</p>
                <p className="mt-1 text-text-muted">
                  Set a 6-digit wallet PIN in{' '}
                  <Link to="/profile" className="font-medium text-brand underline-offset-2 hover:underline">
                    Profile
                  </Link>{' '}
                  before you can withdraw.
                </p>
              </div>
            )}

            {!rulesLoading && withdrawalRules && !withdrawalRules.payout_provider_configured && (
              <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-text">
                <p className="font-medium text-amber-700 dark:text-amber-200">Payout API not configured</p>
                <p className="mt-1 text-text-muted">
                  Withdrawals use Sandbox5X (see <code className="text-xs">.cursor/sandbox5x-docs/withdrawal.md</code> on the API).
                  Set <code className="text-xs">SANDBOX5X_*</code> in the Laravel <code className="text-xs">.env</code> and restart the API.
                </p>
              </div>
            )}

            {!rulesLoading && withdrawalRules && !withdrawalRules.withdrawals_enabled && (
              <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm text-text">
                <p className="font-medium text-red-600 dark:text-red-300">Withdrawals are disabled</p>
                <p className="mt-1 text-text-muted">An administrator must enable withdrawals in system settings.</p>
              </div>
            )}

            {/* Withdrawal account + payout fields: skeleton while loading, then fade in */}
            {isLoadingPaymentMethods ? (
              <div className="space-y-4" aria-busy="true" aria-label="Loading withdrawal accounts">
                <div>
                  <Label>Withdraw to</Label>
                  <Skeleton className="mt-2 h-10 w-full rounded-lg" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-10 w-full rounded-lg" />
                  <Skeleton className="h-3 w-full max-w-sm" />
                </div>
              </div>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.38, ease: [0.25, 0.1, 0.25, 1] }}
                className="space-y-6"
              >
                <div>
                  <Label>Withdraw to</Label>
                  <Select value={selectedPaymentMethod} onValueChange={handlePaymentMethodChange}>
                    <SelectTrigger className="w-full bg-bg border-border/50 mt-2">
                      <SelectValue placeholder="Choose an account" />
                    </SelectTrigger>
                    <SelectContent className="bg-surface border-border">
                      {paymentMethods.length === 0 ? (
                        <SelectItem value="no-methods" disabled>
                          <div className="flex items-center gap-2 text-text-muted">
                            <span>No withdrawal accounts — add one in Payout</span>
                          </div>
                        </SelectItem>
                      ) : (
                        paymentMethods.map((method) => (
                          <SelectItem key={method.id} value={method.id.toString()}>
                            <div className="flex items-center gap-2">
                              {method.method_type === 'bank_account' ? (
                                <Building2 className="w-4 h-4" />
                              ) : (
                                <Smartphone className="w-4 h-4" />
                              )}
                              <div className="flex flex-col">
                                <span className="font-medium">
                                  {method.method_type === 'bank_account' ? method.bank_name : 'PromptPay'}
                                </span>
                                <span className="text-xs text-text-muted">
                                  {method.method_type === 'bank_account'
                                    ? `****${method.account_number?.slice(-4)} - ${method.account_holder_name}`
                                    : method.promptpay_id}
                                </span>
                              </div>
                              {method.is_default && (
                                <span className="text-xs bg-accent/10 text-accent px-2 py-1 rounded-full ml-auto">
                                  Default
                                </span>
                              )}
                            </div>
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <AnimatePresence mode="wait">
                  {selectedMethod?.method_type === 'bank_account' && (
                    <motion.div
                      key="bank-fields"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.28, ease: [0.25, 0.1, 0.25, 1] }}
                      className="space-y-4"
                    >
                      <div>
                        <Label>Account Number</Label>
                        <Input
                          type="text"
                          placeholder="Enter account number"
                          value={accountNumber}
                          onChange={(e) => setAccountNumber(e.target.value)}
                          className="mt-2 bg-bg border-border/50"
                        />
                      </div>

                      <div>
                        <Label>Account Name</Label>
                        <Input
                          type="text"
                          placeholder="Enter account holder name"
                          value={accountName}
                          onChange={(e) => setAccountName(e.target.value)}
                          className="mt-2 bg-bg border-border/50"
                        />
                      </div>

                      <div>
                        <Label>Bank code (for payout)</Label>
                        <Input
                          type="text"
                          placeholder={
                            selectedMethod?.bank_code
                              ? `Saved: ${selectedMethod.bank_code}`
                              : 'e.g. SCB, KBNK — required by provider'
                          }
                          value={payoutBankCode}
                          onChange={(e) => setPayoutBankCode(e.target.value)}
                          className="mt-2 bg-bg border-border/50"
                        />
                        <p className="mt-1 text-xs text-text-muted">
                          Used as <span className="font-mono">beneficiary_bank</span> for Sandbox5X. Optional if stored on
                          this account or set as{' '}
                          <span className="font-mono">SANDBOX5X_DEFAULT_BANK_CODE</span> on the server.
                        </p>
                      </div>
                    </motion.div>
                  )}

                  {selectedMethod?.method_type === 'promptpay' && (
                    <motion.div
                      key="promptpay-fields"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.28, ease: [0.25, 0.1, 0.25, 1] }}
                    >
                      <Label>PromptPay ID</Label>
                      <Input
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        placeholder="Phone number or National ID"
                        value={promptPayId}
                        maxLength={PROMPTPAY_MAX_DIGITS}
                        onChange={(e) => setPromptPayId(clampPromptPayDigits(e.target.value))}
                        className="mt-2 bg-bg border-border/50"
                      />
                      <p className="text-xs text-text-muted mt-2">
                        Mobile (10 digits) or national ID (13 digits). Up to {PROMPTPAY_MAX_DIGITS} digits — non-digits are
                        ignored.
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}

            <div className="relative overflow-hidden rounded-2xl border border-orange-500/35 bg-gradient-to-br from-orange-500/15 via-orange-600/10 to-transparent p-4 dark:border-orange-400/30 dark:from-orange-950/50 dark:via-orange-950/30 dark:to-transparent">
              <div
                className="pointer-events-none absolute inset-0 opacity-90 dark:opacity-100"
                aria-hidden
                style={{
                  background:
                    'radial-gradient(ellipse 95% 85% at 12% -10%, rgba(251, 146, 60, 0.22), transparent 52%)',
                }}
              />
              <div className="relative flex gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#c2410c]/90 to-[#7c2d12]/90 shadow-[0_6px_18px_rgba(234,88,12,0.35)] ring-1 ring-orange-400/35 dark:from-[#ea580c]/80 dark:to-[#9a3412]/90">
                  <AlertTriangle className="h-5 w-5 text-orange-50 drop-shadow-sm" aria-hidden />
                </div>
                <div className="min-w-0 text-sm">
                  <p className="mb-1 font-semibold text-orange-950 dark:text-orange-50">
                    Double-check your payout details
                  </p>
                  <p className="leading-relaxed text-orange-900/85 dark:text-orange-100/80">
                    Wrong bank or PromptPay info can delay or misroute funds and may not be reversible. Timing depends on
                    your bank.
                  </p>
                </div>
              </div>
            </div>

            <ThbAmountField
              id="withdraw-thb-amt"
              label="Amount (THB)"
              value={amount}
              onValueChange={applyWithdrawAmount}
            />
            {withdrawalRules ? (
              <p className="-mt-2 text-xs text-text-muted">
                Min ฿{withdrawalRules.min_amount_thb.toFixed(2)} · Max ฿{withdrawalRules.max_amount_thb.toLocaleString()}{' '}
                · Available ฿{maxAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            ) : null}

            {/* Fee Display */}
            <div className="space-y-2 rounded-xl border border-border/40 bg-bg p-4">
              <div className="flex justify-between text-sm">
                <span className="text-text-muted">Amount</span>
                <span className="font-medium tabular-nums text-text">
                  {formatThb(Number.isFinite(parseFloat(amount)) ? parseFloat(amount) : 0)} THB
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-text-muted">Network Fee ({getFeePercent()}%)</span>
                <span className="tabular-nums text-text">{formatThb(getFee())} THB</span>
              </div>
              <div className="h-px bg-border/80" />
              <div className="flex justify-between font-semibold">
                <span>Total</span>
                <span className="tabular-nums">{formatThb(getTotalAmount())} THB</span>
              </div>
            </div>

            {/* Submit — same orange metal + glow as bottom bar Scan; shine when enabled */}
            <motion.button
              type="button"
              disabled={reviewSubmitDisabled}
              onClick={handleSubmit}
              className={cn(
                'relative inline-flex w-full items-center justify-center overflow-hidden rounded-xl px-4 py-3.5 text-base font-semibold transition-[transform,filter] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/55 focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                reviewSubmitActive &&
                  'text-white ring-2 ring-orange-400/40 ring-offset-2 ring-offset-background hover:brightness-[1.06] active:scale-[0.99]',
                reviewSubmitDisabled && 'cursor-not-allowed bg-muted text-muted-foreground opacity-90 shadow-none ring-0',
              )}
              style={
                reviewSubmitActive
                  ? {
                      background: scanOrangeMetalGradient,
                      boxShadow: `${scanOrangeMetalBoxShadow}, 0 10px 32px rgba(234, 88, 12, 0.38)`,
                    }
                  : undefined
              }
              whileTap={reviewSubmitActive ? { scale: 0.985 } : undefined}
            >
              {reviewSubmitActive && !reduceMotion ? (
                <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl" aria-hidden>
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
              ) : null}
              <span className="relative z-10">Review Transaction</span>
            </motion.button>
          </div>
        </motion.div>

        <Dialog open={successModalOpen} onOpenChange={setSuccessModalOpen}>
          <DialogContent
            className={cn(
              'max-w-[420px] gap-0 overflow-hidden border-border/50 bg-gradient-to-b from-brand/25 via-surface to-bg p-0 shadow-2xl sm:rounded-2xl',
              '[&>button]:hidden'
            )}
          >
            <div className="relative px-6 pb-6 pt-2">
              <div
                className="pointer-events-none absolute inset-x-8 -top-4 h-36 rounded-full bg-brand/20 blur-3xl"
                aria-hidden
              />
              <div className="flex justify-center pt-4">
                <motion.div
                  className="relative flex h-28 w-28 items-center justify-center rounded-3xl bg-brand/15 ring-1 ring-brand/25"
                  animate={{ y: [0, -6, 0] }}
                  transition={{ duration: 3, ease: 'easeInOut', repeat: Infinity }}
                >
                  <img
                    src={dragonIcon}
                    alt=""
                    className="h-20 w-20 object-contain drop-shadow-[0_8px_24px_rgba(249,115,22,0.35)]"
                  />
                </motion.div>
              </div>

              <DialogHeader className="mt-4 space-y-2 text-center sm:text-center">
                <DialogTitle className="text-2xl font-bold tracking-tight text-text">Withdrawal submitted</DialogTitle>
                <DialogDescription className="text-base text-text-muted">
                  Your payout request was sent for processing. Funds leave your TomYum balance now; arrival time depends
                  on the rail and your bank.
                </DialogDescription>
              </DialogHeader>

              {successSnapshot && (
                <div className="mt-5 space-y-3 rounded-xl border border-border/60 bg-bg/50 px-4 py-3 text-sm">
                  <div className="flex justify-between gap-3 border-b border-border/40 pb-2">
                    <span className="text-text-muted">Amount</span>
                    <span className="font-semibold tabular-nums text-text">{formatThb(successSnapshot.amount_thb)} THB</span>
                  </div>
                  <div className="flex justify-between gap-3 border-b border-border/40 pb-2">
                    <span className="text-text-muted">Network fee</span>
                    <span className="font-medium tabular-nums text-text">{formatThb(successSnapshot.fee_thb)} THB</span>
                  </div>
                  <div className="flex justify-between gap-3 border-b border-border/40 pb-2">
                    <span className="text-text-muted">Total deducted</span>
                    <span className="font-semibold tabular-nums text-text">{formatThb(successSnapshot.total_debit_thb)} THB</span>
                  </div>
                  <div className="flex justify-between gap-3 border-b border-border/40 pb-2">
                    <span className="text-text-muted">To</span>
                    <span className="max-w-[58%] text-right font-medium text-text">{successSnapshot.destination_label}</span>
                  </div>
                  <div className="flex justify-between gap-3 border-b border-border/40 pb-2">
                    <span className="text-text-muted">Details</span>
                    <span className="max-w-[58%] break-all text-right text-xs text-text">{successSnapshot.destination_detail}</span>
                  </div>
                  <div className="flex justify-between gap-3 pt-0.5">
                    <span className="text-text-muted">Reference</span>
                    <span className="font-mono text-xs text-text">{successSnapshot.merchant_order_id}</span>
                  </div>
                </div>
              )}

              <DialogFooter className="mt-6 flex-col gap-2 sm:flex-col">
                <Button
                  type="button"
                  className="h-12 w-full bg-warning text-base font-semibold text-warning-foreground shadow-lg shadow-warning/20 hover:bg-warning/90"
                  onClick={() => {
                    setSuccessModalOpen(false);
                    navigate('/dashboard');
                  }}
                >
                  Go to my wallet
                </Button>
                <Button type="button" variant="outline" className="h-12 w-full" onClick={handleAnotherWithdrawal}>
                  Create another withdrawal
                </Button>
              </DialogFooter>
            </div>
          </DialogContent>
        </Dialog>
      </main>
      </WalletLayout>
    </AuthGuard>
  );
}