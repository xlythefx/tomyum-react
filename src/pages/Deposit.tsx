import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Calculator,
  CheckCircle2,
  CircleHelp,
  Coins,
  Copy,
  ExternalLink,
  Clock,
  Layers,
  Loader2,
  QrCode,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import dragonIcon from '@/assets/dragon-icon.png';
import { AuthGuard } from '@/components/guards/AuthGuard';
import { WalletLayout } from '@/components/layouts/WalletLayout';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import {
  scanOrangeMetalBoxShadow,
  scanOrangeMetalGradient,
} from '@/components/ui/metalScanCircle';
import { depositAPI } from '@/lib/api';
import { CRYPTO_ICON_URL, type SupportedCryptoId as CryptoId } from '@/constants/cryptoIcons';

const CRYPTO_OPTIONS = [
  { id: 'BTC' as const, label: 'Bitcoin', symbol: 'BTC', network: 'BTC Mainnet' },
  { id: 'ETH' as const, label: 'Ethereum', symbol: 'ETH', network: 'Ethereum Mainnet' },
  { id: 'USDT' as const, label: 'Tether', symbol: 'USDT', network: 'Ethereum (ERC-20)' },
  { id: 'USDC' as const, label: 'USD Coin', symbol: 'USDC', network: 'Ethereum (ERC-20)' },
];

/** Minimum amounts aligned with backend `getMinCryptoAmount`. */
const MIN_CRYPTO_PLACEHOLDER: Record<CryptoId, string> = {
  BTC: '0.00001',
  ETH: '0.0001',
  USDT: '0.01',
  USDC: '0.01',
};

const fadeUp = {
  hidden: { opacity: 0, y: 8 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.05, duration: 0.28, ease: [0.25, 0.46, 0.45, 0.94] as const },
  }),
};

function parsePositiveAmount(raw: string): number | null {
  const n = parseFloat(raw.replace(/,/g, ''));
  if (Number.isNaN(n) || n <= 0) return null;
  return n;
}

function qrCodeDataUrl(payload: string, size = 240): string {
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(payload)}`;
}

function formatMmSs(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/** Stablecoins: exactly 2 dp. BTC/ETH: 2–8 dp so small amounts stay readable. */
function formatDepositCryptoAmount(amount: number | undefined | null, symbol: string | undefined): string {
  if (amount == null || Number.isNaN(Number(amount))) return '—';
  const n = Number(amount);
  const s = (symbol ?? '').toUpperCase();
  if (s === 'USDT' || s === 'USDC') {
    return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  if (s === 'BTC' || s === 'ETH') {
    return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 8 });
  }
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatThbTwoDecimals(thb: number): string {
  return thb.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

const STATUS_POLL_MS = 25000;

/** Best-effort block explorer link for TX (test vs main heuristics from deposit address). */
function transactionExplorerUrl(cryptocurrency: string, txHash: string, depositAddress?: string): string {
  const c = cryptocurrency.toUpperCase();
  const addr = (depositAddress || '').toLowerCase();
  if (c === 'BTC') {
    if (addr.startsWith('bcrt') || addr.startsWith('tb1') || addr.startsWith('m') || addr.startsWith('n2')) {
      return `https://mempool.space/testnet/tx/${txHash}`;
    }
    return `https://mempool.space/tx/${txHash}`;
  }
  if (c === 'ETH' || c === 'USDT' || c === 'USDC') {
    return `https://sepolia.etherscan.io/tx/${txHash}`;
  }
  return `https://etherscan.io/tx/${txHash}`;
}

export default function Deposit() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const paymentStatus = searchParams.get('payment');

  const [crypto, setCrypto] = useState<CryptoId>('USDT');
  const [depositAmount, setDepositAmount] = useState('');
  const [loading, setLoading] = useState(false);

  const [depositResult, setDepositResult] = useState<{
    payment_url?: string;
    payment_type?: string;
    payment_page?: string;
    payment_page_url?: string;
    destination?: string;
    display_mode?: 'inline' | 'payment_page';
    deposit_id?: string | null;
    pay_within_seconds?: number;
    payment_network?: {
      headline?: string;
      subtitle?: string;
      asset_code?: string;
    };
    inline?: {
      address?: string;
      qr_payload?: string;
      amount_crypto_formatted?: string;
      rate_requested?: string | null;
      rate_expired_at?: string | null;
      payment_network?: { headline?: string; subtitle?: string; asset_code?: string };
    } | null;
    tracking_id?: string;
    crypto_amount?: number;
    cryptocurrency?: string;
    estimated_thb?: number;
    status_label?: string;
    status_phase?: string;
    confirmations?: number | null;
    confirmations_needed?: number;
  } | null>(null);

  /** Server + polling snapshot for status / confirmations */
  const [liveStatus, setLiveStatus] = useState<{
    status_label: string;
    status_phase: string;
    confirmations: number | null;
    transaction_hash: string | null;
  } | null>(null);

  const [payExpiresAt, setPayExpiresAt] = useState<number | null>(null);
  const [remainingSec, setRemainingSec] = useState(0);
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [paidModalOpen, setPaidModalOpen] = useState(false);
  /** Avoid reopening celebration for the same deposit tracking id */
  const paidCelebrationShownForTracking = useRef<string | null>(null);

  const amountError = depositAmount.trim() === '' ? null : parsePositiveAmount(depositAmount) === null;

  const depositAddress = depositResult?.inline?.address ?? depositResult?.destination ?? '';
  /** BIP21 / ethereum: URI when provided; else raw address */
  const qrPayload = depositResult?.inline?.qr_payload ?? depositAddress;

  const qrSrc = useMemo(() => {
    if (!qrPayload) return '';
    return qrCodeDataUrl(qrPayload, 280);
  }, [qrPayload]);

  const coinMeta = CRYPTO_OPTIONS.find((c) => c.id === crypto);

  const handleDeposit = async () => {
    const amt = parsePositiveAmount(depositAmount);
    if (amt === null) {
      toast({ title: 'Enter an amount', description: 'Use a number greater than zero.', variant: 'destructive' });
      return;
    }

    setLoading(true);
    setDepositResult(null);

    try {
      const res = await depositAPI.create(amt, crypto);

      if (!res.success) {
        throw new Error(res.error || 'Failed to create deposit');
      }

      // Always stay on this page — show address + QR (no external redirect).
      setDepositResult(res);
      const within = typeof res.pay_within_seconds === 'number' ? res.pay_within_seconds : 1800;
      setPayExpiresAt(Date.now() + within * 1000);
      setLiveStatus({
        status_label: res.status_label ?? 'Awaiting payment',
        status_phase: res.status_phase ?? 'awaiting',
        confirmations: res.confirmations ?? null,
        transaction_hash: null,
      });
    } catch (err: any) {
      const message = err?.response?.data?.error || err?.message || 'Failed to create deposit';
      toast({ title: 'Deposit Error', description: message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const copyAddress = async () => {
    if (!depositAddress) return;
    try {
      await navigator.clipboard.writeText(depositAddress);
      toast({ title: 'Copied', description: 'Address copied to clipboard.' });
    } catch {
      toast({ title: 'Copy failed', variant: 'destructive' });
    }
  };

  const resetForm = () => {
    setDepositResult(null);
    setDepositAmount('');
    setPayExpiresAt(null);
    setRemainingSec(0);
    setLiveStatus(null);
    setPaidModalOpen(false);
    paidCelebrationShownForTracking.current = null;
  };

  useEffect(() => {
    if (payExpiresAt == null) return;
    const tick = () => {
      const left = Math.max(0, Math.ceil((payExpiresAt - Date.now()) / 1000));
      setRemainingSec(left);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [payExpiresAt]);

  useEffect(() => {
    const tid = depositResult?.tracking_id;
    if (!tid) return;

    let cancelled = false;

    const pull = async () => {
      try {
        const r = await depositAPI.getStatus(tid);
        if (cancelled || !r?.success || !r.data) return;
        const d = r.data;
        setLiveStatus({
          status_label: d.status_label ?? 'Awaiting payment',
          status_phase: d.status_phase ?? 'awaiting',
          confirmations: d.confirmations ?? null,
          transaction_hash: d.transaction_hash ?? null,
        });
      } catch {
        /* keep last snapshot */
      }
    };

    pull();
    const iv = window.setInterval(pull, STATUS_POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(iv);
    };
  }, [depositResult?.tracking_id]);

  const networkDisplay =
    depositResult?.payment_network ??
    depositResult?.inline?.payment_network ??
    null;

  const confirmationsNeeded = depositResult?.confirmations_needed ?? 1;
  const statusLabel = liveStatus?.status_label ?? depositResult?.status_label ?? 'Awaiting payment';
  const statusPhase = liveStatus?.status_phase ?? depositResult?.status_phase ?? 'awaiting';
  const confCount = liveStatus?.confirmations ?? depositResult?.confirmations ?? null;

  useEffect(() => {
    const tid = depositResult?.tracking_id;
    if (!tid || statusPhase !== 'paid') return;
    if (paidCelebrationShownForTracking.current === tid) return;
    paidCelebrationShownForTracking.current = tid;
    setPaidModalOpen(true);
  }, [depositResult?.tracking_id, statusPhase]);

  if (paymentStatus === 'success') {
    return (
      <AuthGuard>
        <WalletLayout title="Deposit crypto" backTo="/dashboard">
          <main className="container mx-auto max-w-lg px-4 py-8 pb-28 md:pb-10">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center gap-5 rounded-2xl border border-border bg-surface p-8 text-center shadow-lg"
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
                <CheckCircle2 className="h-9 w-9 text-green-600 dark:text-green-400" />
              </div>
              <h2 className="text-xl font-semibold text-text">Payment Sent</h2>
              <p className="text-sm text-text-muted">
                Your crypto payment has been detected. Your balance will update once the blockchain confirms the transaction.
              </p>
              <Link to="/dashboard">
                <Button>Return to Dashboard</Button>
              </Link>
            </motion.div>
          </main>
        </WalletLayout>
      </AuthGuard>
    );
  }

  return (
    <AuthGuard>
      <WalletLayout title="Deposit crypto" backTo="/dashboard">
        <main className="container mx-auto max-w-lg px-4 py-8 pb-28 md:pb-10">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-6 rounded-2xl border border-border bg-surface p-5 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.08)] dark:shadow-[0_8px_40px_-12px_rgba(0,0,0,0.65)] sm:p-6"
          >
            {!depositResult ? (
              <>
                <motion.div custom={0} variants={fadeUp} initial="hidden" animate="show" className="space-y-3">
                  <div className="flex items-center gap-2 text-sm font-medium text-text">
                    <Coins className="h-4 w-4 shrink-0 text-brand" aria-hidden />
                    <Label className="text-text">1. Select a Cryptocurrency</Label>
                  </div>
                  <div
                    className="grid grid-cols-2 gap-2.5 sm:gap-3"
                    role="radiogroup"
                    aria-label="Step 1: select cryptocurrency and network"
                  >
                    {CRYPTO_OPTIONS.map((c) => {
                      const selected = crypto === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => setCrypto(c.id)}
                          disabled={loading}
                          className={cn(
                            'flex flex-col gap-2 rounded-xl border-2 p-3 text-left transition-all outline-none focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2 focus-visible:ring-offset-bg',
                            selected
                              ? 'border-brand bg-brand/10 ring-2 ring-brand/25 dark:bg-brand/15'
                              : 'border-border bg-bg hover:border-brand/35 hover:bg-surface-hover/80',
                            loading && 'pointer-events-none opacity-60'
                          )}
                        >
                          <div className="flex items-center gap-2.5">
                            <img
                              src={CRYPTO_ICON_URL[c.id]}
                              alt=""
                              className="h-10 w-10 shrink-0 rounded-full bg-white/90 p-0.5 shadow-sm ring-1 ring-black/5 dark:bg-zinc-900/90 dark:ring-white/10"
                              width={40}
                              height={40}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-sm font-semibold leading-tight text-text">{c.label}</div>
                              <div className="text-xs font-medium text-text-muted">{c.symbol}</div>
                            </div>
                          </div>
                          <p className="text-[10px] leading-snug text-text-muted">{c.network}</p>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>

                <motion.div custom={1} variants={fadeUp} initial="hidden" animate="show" className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium text-text">
                    <Calculator className="h-4 w-4 shrink-0 text-brand" aria-hidden />
                    <Label htmlFor="deposit-amount" className="text-text">
                      2. Enter amount ({coinMeta?.symbol ?? 'crypto'})
                    </Label>
                  </div>
                  <input
                    id="deposit-amount"
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder={MIN_CRYPTO_PLACEHOLDER[crypto]}
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    disabled={loading}
                    className={cn(
                      'min-h-12 w-full rounded-lg border bg-bg px-3 text-sm text-text outline-none transition-colors placeholder:text-text-muted/60 focus:border-brand focus:ring-2 focus:ring-brand/15',
                      amountError ? 'border-red-500/50' : 'border-border'
                    )}
                  />
                </motion.div>

                <motion.div custom={2} variants={fadeUp} initial="hidden" animate="show">
                  <Button
                    type="button"
                    size="lg"
                    onClick={handleDeposit}
                    disabled={loading || depositAmount.trim() === '' || amountError === true}
                    className={cn(
                      'w-full gap-2 border-0 bg-gradient-to-r text-white shadow-lg',
                      // Light mode: green gradient
                      'from-emerald-500 via-green-600 to-emerald-600 shadow-emerald-500/25',
                      'hover:from-emerald-600 hover:via-green-700 hover:to-emerald-700',
                      // Dark mode: orange gradient
                      'dark:from-orange-500 dark:via-amber-500 dark:to-orange-600 dark:shadow-orange-500/30',
                      'dark:hover:from-orange-400 dark:hover:via-amber-400 dark:hover:to-orange-500',
                      'disabled:from-zinc-400 disabled:via-zinc-500 disabled:to-zinc-500 disabled:opacity-70 disabled:shadow-none',
                      'dark:disabled:from-zinc-600 dark:disabled:via-zinc-600 dark:disabled:to-zinc-600'
                    )}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Generating address…
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        Generate deposit address
                      </>
                    )}
                  </Button>
                </motion.div>
              </>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                className="space-y-5"
              >
                {depositResult.deposit_id != null && depositResult.deposit_id !== '' && (
                  <p className="text-center text-xs text-text-muted">
                    Order <span className="font-medium text-text">#{depositResult.deposit_id}</span>
                  </p>
                )}

                {networkDisplay && (
                  <div className="rounded-xl border border-border bg-bg/60 px-4 py-3">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-text-muted">Network</p>
                    <p className="mt-1 text-sm font-semibold leading-snug text-text">{networkDisplay.headline}</p>
                    {networkDisplay.subtitle && networkDisplay.subtitle !== networkDisplay.headline && (
                      <p className="mt-1 text-xs text-text-muted">{networkDisplay.subtitle}</p>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between rounded-xl border border-border bg-bg/60 px-4 py-3 text-sm">
                  <span className="flex items-center gap-2 text-text-muted">
                    <Clock className="h-4 w-4 shrink-0" aria-hidden />
                    Pay within
                  </span>
                  <span
                    className={cn(
                      'font-mono text-base font-semibold tabular-nums text-text',
                      remainingSec === 0 && 'text-amber-600 dark:text-amber-400'
                    )}
                  >
                    {remainingSec > 0 ? formatMmSs(remainingSec) : '0:00'}
                  </span>
                </div>

                <div className="rounded-xl border border-border bg-bg/60 px-4 py-3 text-center text-sm">
                  <span className="text-text-muted">Send exactly </span>
                  <span className="font-semibold tabular-nums text-text">
                    {formatDepositCryptoAmount(depositResult.crypto_amount, depositResult.cryptocurrency)}{' '}
                    {depositResult.cryptocurrency}
                  </span>
                  {depositResult.estimated_thb != null && depositResult.estimated_thb > 0 && (
                    <span className="text-text-muted">
                      {' '}
                      (~{formatThbTwoDecimals(depositResult.estimated_thb)} THB est.)
                    </span>
                  )}
                </div>

                {depositAddress ? (
                  <>
                    <div className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-bg/50 p-5 sm:p-6">
                      <motion.div
                        initial={{ scale: 0.92, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 24 }}
                        className="rounded-xl bg-white p-3 shadow-sm dark:bg-zinc-100"
                      >
                        <img src={qrSrc} alt="Deposit QR" className="h-[200px] w-[200px] sm:h-[220px] sm:w-[220px]" />
                      </motion.div>
                      <p className="flex max-w-sm items-start gap-2 text-center text-xs leading-relaxed text-text-muted">
                        <QrCode className="mx-auto mt-0.5 h-3.5 w-3.5 shrink-0 sm:mx-0" />
                        <span>Scan to send {depositResult.cryptocurrency}</span>
                      </p>
                    </div>

                    <div className="space-y-2">
                      <span className="text-xs font-medium uppercase tracking-wide text-text-muted">
                        Deposit address
                      </span>
                      <div className="flex gap-2">
                        <div className="min-w-0 flex-1 break-all rounded-xl border border-border bg-surface px-3 py-3 font-mono text-xs leading-relaxed text-text">
                          {depositAddress}
                        </div>
                        <Button type="button" variant="outline" size="icon" className="shrink-0" onClick={copyAddress}>
                          <Copy className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </>
                ) : (
                  (depositResult.payment_page || depositResult.payment_page_url || depositResult.payment_url) && (
                    <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-center text-sm text-text">
                      No deposit address was returned yet. You can{' '}
                      <a
                        href={depositResult.payment_page || depositResult.payment_page_url || depositResult.payment_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-brand underline underline-offset-2"
                      >
                        open the secure payment page
                      </a>{' '}
                      in a new tab, or try again.
                    </p>
                  )
                )}

                {(depositResult.payment_page || depositResult.payment_page_url) && depositAddress && (
                  <a
                    href={depositResult.payment_page || depositResult.payment_page_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 text-xs text-text-muted underline-offset-2 hover:text-text hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open hosted payment page (optional)
                  </a>
                )}

                <div className="space-y-2 rounded-xl border border-border bg-bg/40 px-4 py-3">
                  <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wide text-text-muted">
                    <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    Status & confirmations
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        'inline-flex h-2 w-2 shrink-0 rounded-full',
                        statusPhase === 'paid' && 'bg-green-500',
                        statusPhase === 'confirming' && 'bg-amber-400',
                        statusPhase === 'failed' && 'bg-red-500',
                        statusPhase === 'awaiting' && 'bg-amber-500/90'
                      )}
                      aria-hidden
                    />
                    <p className="text-sm font-medium text-text">{statusLabel}</p>
                  </div>
                  <p className="text-xs text-text-muted">
                    Block confirmations:{' '}
                    {confCount != null ? (
                      <span className="font-medium text-text">
                        {confCount} / {confirmationsNeeded}
                      </span>
                    ) : (
                      '—'
                    )}
                    <span className="ml-1">(refreshed automatically)</span>
                  </p>
                  {liveStatus?.transaction_hash && (
                    <p className="break-all font-mono text-[11px] leading-relaxed text-text-muted">
                      Tx: {liveStatus.transaction_hash}
                    </p>
                  )}
                </div>

                <p className="text-center text-[11px] leading-relaxed text-text-muted">
                  Wrong asset or network can mean loss — double-check before sending.
                </p>

                <Button type="button" variant="outline" className="w-full" onClick={() => setCancelConfirmOpen(true)}>
                  Cancel
                </Button>

                <AlertDialog open={cancelConfirmOpen} onOpenChange={setCancelConfirmOpen}>
                  <AlertDialogContent className="border-border bg-surface text-text sm:rounded-2xl">
                    <AlertDialogHeader>
                      <AlertDialogTitle className="flex items-start gap-2.5 text-left">
                        <CircleHelp
                          className="mt-0.5 h-5 w-5 shrink-0 text-brand"
                          aria-hidden
                        />
                        <span>Leave this deposit?</span>
                      </AlertDialogTitle>
                      <AlertDialogDescription className="text-left text-base leading-relaxed text-text-muted">
                        You’ll step away from this QR and payment details — totally fine if you haven’t sent anything
                        yet. Already sent crypto? It might still land; keep an eye on your wallet, or start a new deposit
                        anytime.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    {/* One row on all breakpoints: destructive / low-emphasis left, safe primary right */}
                    <AlertDialogFooter className="!flex !flex-row flex-nowrap items-stretch gap-2 sm:gap-3">
                      <AlertDialogAction
                        className={cn(
                          'order-1 flex min-h-[2.75rem] flex-1 basis-0 items-center justify-center gap-2 rounded-xl border border-border/80 px-3 py-2.5 text-sm font-medium',
                          '!bg-bg !text-text-muted hover:!bg-surface-hover hover:!text-text',
                          'focus-visible:ring-2 focus-visible:ring-border focus-visible:ring-offset-2',
                        )}
                        onClick={() => {
                          resetForm();
                          setCancelConfirmOpen(false);
                        }}
                      >
                        <XCircle className="h-4 w-4 shrink-0 opacity-80" aria-hidden />
                        Yes, leave
                      </AlertDialogAction>
                      <AlertDialogCancel
                        className={cn(
                          'order-2 flex min-h-[2.75rem] flex-1 basis-0 items-center justify-center gap-2 rounded-xl border-0 px-3 py-2.5 text-sm font-semibold !text-white',
                          '!border-0 !bg-transparent hover:!bg-transparent hover:brightness-[1.05] active:scale-[0.99]',
                          'ring-2 ring-orange-400/40 ring-offset-2 ring-offset-background',
                          'focus-visible:ring-2 focus-visible:ring-orange-400/55 focus-visible:ring-offset-2',
                          'm-0',
                        )}
                        style={{
                          background: scanOrangeMetalGradient,
                          boxShadow: `${scanOrangeMetalBoxShadow}, 0 8px 24px rgba(234, 88, 12, 0.32)`,
                        }}
                      >
                        <QrCode className="h-4 w-4 shrink-0 opacity-95" aria-hidden />
                        No, stay here
                      </AlertDialogCancel>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </motion.div>
            )}

            {!depositResult && (
              <p className="text-center text-[11px] leading-relaxed text-text-muted">
                Deposits are processed through our payment network. Your balance updates after the blockchain confirms your
                transfer.
              </p>
            )}
          </motion.div>
        </main>

        <Dialog open={paidModalOpen} onOpenChange={setPaidModalOpen}>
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
                  <img src={dragonIcon} alt="" className="h-20 w-20 object-contain drop-shadow-[0_8px_24px_rgba(249,115,22,0.35)]" />
                </motion.div>
              </div>

              <DialogHeader className="mt-4 space-y-2 text-center sm:text-center">
                <DialogTitle className="text-2xl font-bold tracking-tight text-text">
                  Payment confirmed
                </DialogTitle>
                <DialogDescription className="text-base text-text-muted">
                  Your crypto has been deposited successfully. Your TomYum balance has been updated.
                </DialogDescription>
              </DialogHeader>

              <div className="mt-5 space-y-3 rounded-xl border border-border/60 bg-bg/50 px-4 py-3 text-sm">
                <div className="flex justify-between gap-3 border-b border-border/40 pb-2">
                  <span className="text-text-muted">Amount</span>
                  <span className="font-semibold tabular-nums text-text">
                    {formatDepositCryptoAmount(depositResult?.crypto_amount, depositResult?.cryptocurrency)}{' '}
                    {depositResult?.cryptocurrency}
                  </span>
                </div>
                {depositResult?.estimated_thb != null && depositResult.estimated_thb > 0 && (
                  <div className="flex justify-between gap-3 border-b border-border/40 pb-2">
                    <span className="text-text-muted">Credited (est.)</span>
                    <span className="font-medium tabular-nums text-text">
                      {formatThbTwoDecimals(depositResult.estimated_thb)} THB
                    </span>
                  </div>
                )}
                {depositResult?.deposit_id != null && depositResult.deposit_id !== '' && (
                  <div className="flex justify-between gap-3 border-b border-border/40 pb-2">
                    <span className="text-text-muted">Order</span>
                    <span className="font-mono text-xs text-text">#{depositResult.deposit_id}</span>
                  </div>
                )}
                {networkDisplay?.headline && (
                  <div className="flex justify-between gap-3 border-b border-border/40 pb-2">
                    <span className="text-text-muted">Network</span>
                    <span className="max-w-[55%] text-right text-xs text-text">{networkDisplay.headline}</span>
                  </div>
                )}
                <div className="flex justify-between gap-3 border-b border-border/40 pb-2">
                  <span className="text-text-muted">Confirmations</span>
                  <span className="font-medium text-text">
                    {confCount ?? '—'} / {confirmationsNeeded}
                  </span>
                </div>
                {liveStatus?.transaction_hash && (
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[11px] font-medium uppercase tracking-wide text-text-muted">Transaction</span>
                    <a
                      href={transactionExplorerUrl(
                        depositResult?.cryptocurrency ?? '',
                        liveStatus.transaction_hash,
                        depositAddress
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-start gap-2 break-all text-xs font-mono text-brand underline-offset-2 hover:underline"
                    >
                      {liveStatus.transaction_hash}
                      <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    </a>
                    <p className="text-[10px] leading-snug text-text-muted">
                      Opens a public block explorer. If the page does not load, your asset may use a different network.
                    </p>
                  </div>
                )}
              </div>

              <DialogFooter className="mt-6 flex-col gap-2 sm:flex-col">
                <Button
                  type="button"
                  className="h-12 w-full bg-warning text-base font-semibold text-warning-foreground shadow-lg shadow-warning/20 hover:bg-warning/90"
                  onClick={() => {
                    setPaidModalOpen(false);
                    navigate('/dashboard');
                  }}
                >
                  Go to my wallet
                </Button>
                <button
                  type="button"
                  className="text-center text-xs text-text-muted underline-offset-2 hover:text-text hover:underline"
                  onClick={() => setPaidModalOpen(false)}
                >
                  Stay on this page
                </button>
              </DialogFooter>
            </div>
          </DialogContent>
        </Dialog>
      </WalletLayout>
    </AuthGuard>
  );
}
