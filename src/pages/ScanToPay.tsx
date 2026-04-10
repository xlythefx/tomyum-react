import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { QrCode, Camera, Upload, Loader2, CheckCircle2, ArrowRight, RotateCcw, ImagePlus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { AuthGuard } from '@/components/guards/AuthGuard';
import { WalletLayout } from '@/components/layouts/WalletLayout';
import { Html5Qrcode } from 'html5-qrcode';
import { toast } from '@/hooks/use-toast';
import { clampPromptPayDigits, PROMPTPAY_MAX_DIGITS } from '@/lib/utils';
import { parsePromptPayQr, isValidPromptPayId, formatPromptPayDisplay } from '@/lib/parsePromptPayQr';
import { withdrawalAPI } from '@/lib/api';
import dragonIcon from '@/assets/dragon-icon.png';
import type { ScanTransferDraftState, WithdrawSuccessSnapshot } from '@/types/withdrawal';

const SCAN_REGION_ID = 'qr-reader-live';
const FILE_SCANNER_ID = 'qr-file-scanner-anchor';
/** Avoid toast spam when the camera keeps decoding the same invalid QR. */
const INVALID_QR_TOAST_COOLDOWN_MS = 2800;

const AMOUNT_QUICK_ADD = [10, 50, 100] as const;

function formatThbAmountField(n: number): string {
  if (!Number.isFinite(n) || n < 0) return '';
  const r = Math.round(n * 100) / 100;
  if (Number.isInteger(r)) return String(r);
  return r.toFixed(2);
}

function parseAmountThb(raw: string): number {
  const t = raw.trim().replace(/,/g, '');
  if (t === '') return 0;
  const n = Number.parseFloat(t);
  return Number.isFinite(n) ? n : 0;
}

function formatThb(n: number) {
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function ScanToPay() {
  const navigate = useNavigate();
  const location = useLocation();

  const [reviewMode, setReviewMode] = useState(false);
  const [promptPayId, setPromptPayId] = useState('');
  const [amount, setAmount] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraFailed, setCameraFailed] = useState(false);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [feePercent, setFeePercent] = useState(5);
  const [successSnapshot, setSuccessSnapshot] = useState<WithdrawSuccessSnapshot | null>(null);
  const [successModalOpen, setSuccessModalOpen] = useState(false);

  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInitialised = useRef(false);
  const lastInvalidQrToastAt = useRef(0);

  // Load fee percent from withdrawal rules
  useEffect(() => {
    withdrawalAPI.getRules().then((res) => {
      if (res.success) setFeePercent(res.fee_percent);
    }).catch(() => { /* use default */ });
  }, []);

  // Handle success state when navigated back from ScanToPayConfirm
  useEffect(() => {
    const state = location.state as { transferSuccess?: WithdrawSuccessSnapshot } | null;
    if (state?.transferSuccess) {
      setSuccessSnapshot(state.transferSuccess);
      setSuccessModalOpen(true);
      // Clear state so a refresh doesn't re-open the modal
      navigate('/scan-to-pay', { replace: true, state: {} });
    }
  }, [location.state, navigate]);

  const getFee = useCallback(() => {
    const amountNum = parseAmountThb(amount);
    if (!Number.isFinite(amountNum) || amountNum <= 0) return 0;
    return Math.round(amountNum * (feePercent / 100) * 100) / 100;
  }, [amount, feePercent]);

  const getTotal = useCallback(() => {
    const amountNum = parseAmountThb(amount);
    if (!Number.isFinite(amountNum) || amountNum <= 0) return 0;
    return Math.round((amountNum + getFee()) * 100) / 100;
  }, [amount, getFee]);

  const stopScanning = useCallback(async () => {
    if (html5QrCodeRef.current) {
      try {
        await html5QrCodeRef.current.stop();
        html5QrCodeRef.current.clear();
      } catch {
        /* already stopped */
      }
      html5QrCodeRef.current = null;
    }
    setIsScanning(false);
    setCameraStarting(false);
  }, []);

  const applyDecoded = useCallback(
    (decodedText: string) => {
      const parsed = parsePromptPayQr(decodedText);
      const id = clampPromptPayDigits(parsed.promptPayId);

      if (!isValidPromptPayId(id)) {
        const now = Date.now();
        if (now - lastInvalidQrToastAt.current >= INVALID_QR_TOAST_COOLDOWN_MS) {
          lastInvalidQrToastAt.current = now;
          toast({
            title: 'Not a PromptPay QR',
            description: 'Use a Thai PromptPay QR from a bank app or slip. This code is not a valid PromptPay number.',
            variant: 'destructive',
          });
        }
        return;
      }

      void stopScanning();
      setPromptPayId(id);
      if (parsed.amountThb) {
        setAmount(parsed.amountThb);
      }
      setReviewMode(true);
      toast({
        title: 'QR code accepted!',
        description: `Sending to PromptPay ${formatPromptPayDisplay(id)}`,
      });
    },
    [stopScanning]
  );

  const startCameraScan = useCallback(async () => {
    if (html5QrCodeRef.current) {
      await stopScanning();
    }
    setCameraStarting(true);
    setCameraFailed(false);
    try {
      const html5QrCode = new Html5Qrcode(SCAN_REGION_ID);
      html5QrCodeRef.current = html5QrCode;

      await html5QrCode.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 }, aspectRatio: 1.0 },
        (decodedText) => applyDecoded(decodedText),
        () => {}
      );
      setIsScanning(true);
    } catch {
      setCameraFailed(true);
      toast({
        title: 'Camera unavailable',
        description: 'Grant camera access or upload a photo of the QR instead.',
        variant: 'destructive',
      });
      html5QrCodeRef.current = null;
    } finally {
      setCameraStarting(false);
    }
  }, [applyDecoded, stopScanning]);

  useEffect(() => {
    if (!cameraInitialised.current && !reviewMode) {
      cameraInitialised.current = true;
      void startCameraScan();
    }
    return () => {
      void stopScanning();
    };
  }, []);

  const handleImageFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast({ title: 'Invalid file', description: 'Choose an image file.', variant: 'destructive' });
      return;
    }
    setUploadBusy(true);
    const scanner = new Html5Qrcode(FILE_SCANNER_ID);
    try {
      const decodedText = await scanner.scanFile(file, false);
      applyDecoded(decodedText);
    } catch {
      toast({
        title: 'No QR found',
        description: 'Try a clearer photo of the PromptPay QR code.',
        variant: 'destructive',
      });
    } finally {
      try { scanner.clear(); } catch { /* ignore */ }
      setUploadBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const onFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) void handleImageFile(f);
  };

  const bumpAmountBy = (delta: number) => {
    const next = Math.max(0, parseAmountThb(amount) + delta);
    setAmount(formatThbAmountField(next));
  };

  const handleConfirmTransfer = () => {
    const id = clampPromptPayDigits(promptPayId);
    if (!id) {
      toast({ title: 'PromptPay ID required', description: 'Enter or scan a PromptPay ID.', variant: 'destructive' });
      return;
    }
    const amountNum = parseAmountThb(amount);
    if (amountNum <= 0) {
      toast({ title: 'Invalid amount', description: 'Enter an amount greater than zero.', variant: 'destructive' });
      return;
    }
    const fee = getFee();
    const total = getTotal();

    const draft: ScanTransferDraftState = {
      amount_thb: amountNum,
      promptpay_id: id,
      fee_thb: fee,
      total_debit_thb: total,
    };

    navigate('/scan-to-pay/confirm', { state: { scanTransferDraft: draft } });
  };

  const handleScanAgain = () => {
    setReviewMode(false);
    setPromptPayId('');
    setAmount('');
    cameraInitialised.current = false;
    void startCameraScan();
  };

  return (
    <AuthGuard>
      <WalletLayout title="Scan to pay" backTo="/dashboard">
        <main className="relative mx-auto max-w-lg px-4 py-6 pb-28 md:pb-10">
          {/* Gradient hero glow */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-60 bg-gradient-to-b from-brand/20 via-brand/5 to-transparent dark:from-brand/15"
            aria-hidden
          />
          <div className="pointer-events-none absolute inset-x-12 top-8 h-32 rounded-full bg-brand/10 blur-3xl" aria-hidden />

          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="relative space-y-5">
            {/* Header */}
            <div className="flex items-center gap-4 rounded-2xl border border-border/40 bg-surface/80 p-5 shadow-sm backdrop-blur">
              <motion.div
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand/15 ring-1 ring-brand/25"
                animate={{ y: [0, -3, 0] }}
                transition={{ duration: 3.5, ease: 'easeInOut', repeat: Infinity }}
              >
                <img
                  src={dragonIcon}
                  alt=""
                  className="h-10 w-10 object-contain drop-shadow-[0_4px_12px_rgba(249,115,22,0.3)]"
                />
              </motion.div>
              <div>
                <h2 className="text-lg font-bold tracking-tight text-text">Pay with PromptPay</h2>
                <p className="text-[13px] leading-snug text-text-muted">
                  Scan or upload a Thai bank PromptPay QR. We&apos;ll fill the transfer details for you.
                </p>
              </div>
            </div>

            <AnimatePresence mode="wait">
              {!reviewMode ? (
                <motion.div
                  key="capture"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="space-y-4"
                >
                  {/* Camera viewfinder */}
                  <div className="overflow-hidden rounded-2xl border border-border/50 bg-black/60 shadow-lg">
                    <div className="relative">
                      <div id={SCAN_REGION_ID} className="min-h-[320px] w-full" />

                      {/* Corner guides overlay */}
                      {isScanning && (
                        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                          <div className="relative h-[250px] w-[250px]">
                            <span className="absolute left-0 top-0 h-6 w-6 rounded-tl-lg border-l-[3px] border-t-[3px] border-brand" />
                            <span className="absolute right-0 top-0 h-6 w-6 rounded-tr-lg border-r-[3px] border-t-[3px] border-brand" />
                            <span className="absolute bottom-0 left-0 h-6 w-6 rounded-bl-lg border-b-[3px] border-l-[3px] border-brand" />
                            <span className="absolute bottom-0 right-0 h-6 w-6 rounded-br-lg border-b-[3px] border-r-[3px] border-brand" />
                          </div>
                        </div>
                      )}

                      {/* Camera starting overlay */}
                      {cameraStarting && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/70">
                          <Loader2 className="h-10 w-10 animate-spin text-brand" />
                          <p className="text-sm font-medium text-white/80">Starting camera…</p>
                        </div>
                      )}

                      {/* Camera failed overlay */}
                      {cameraFailed && !cameraStarting && !isScanning && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-bg/95 p-6 text-center">
                          <Camera className="h-10 w-10 text-text-muted" />
                          <p className="text-sm font-medium text-text">Camera not available</p>
                          <p className="text-xs text-text-muted">Check permissions, or upload a photo below.</p>
                          <Button type="button" size="sm" onClick={() => void startCameraScan()}>
                            <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                            Retry camera
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* Bottom bar with status and upload button */}
                    <div className="flex items-center justify-between gap-3 border-t border-white/10 bg-black/80 px-4 py-3">
                      <div className="flex items-center gap-2">
                        {isScanning ? (
                          <>
                            <span className="relative flex h-2.5 w-2.5">
                              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-60" />
                              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-green-500" />
                            </span>
                            <span className="text-xs font-medium text-green-400">Scanning…</span>
                          </>
                        ) : (
                          <span className="text-xs text-white/50">Camera off</span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="h-8 gap-1.5 text-xs text-white/70 hover:bg-white/10 hover:text-white"
                          disabled={uploadBusy}
                          onClick={() => fileInputRef.current?.click()}
                        >
                          {uploadBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <ImagePlus className="h-3.5 w-3.5" />
                          )}
                          Upload QR
                        </Button>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={onFileInputChange}
                        />
                      </div>
                    </div>
                  </div>

                  <p className="text-center text-xs leading-relaxed text-text-muted">
                    Works with PromptPay QR codes from Thai bank apps, merchant stickers, or screenshots.
                  </p>
                </motion.div>
              ) : (
                <motion.div
                  key="review"
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-6 rounded-2xl border border-border/50 bg-surface p-5 shadow-lg sm:p-7"
                >
                  {/* Success badge */}
                  <div className="flex items-center gap-3 rounded-xl border border-green-500/25 bg-green-500/10 px-4 py-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-500 shadow-md shadow-green-500/25">
                      <CheckCircle2 className="h-5 w-5 text-white" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-green-600 dark:text-green-400">QR code accepted!</p>
                      <p className="text-[13px] leading-snug text-text-muted">
                        Confirm the PromptPay ID and amount, then transfer from your wallet.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-6">
                    {/* PromptPay ID field */}
                    <div className="space-y-2">
                      <Label htmlFor="pp-id" className="text-sm font-medium text-text">
                        PromptPay ID
                      </Label>
                      <Input
                        id="pp-id"
                        inputMode="numeric"
                        autoComplete="off"
                        maxLength={PROMPTPAY_MAX_DIGITS}
                        value={promptPayId}
                        onChange={(e) => setPromptPayId(clampPromptPayDigits(e.target.value))}
                        className="h-12 rounded-xl border-border/80 bg-bg text-base font-semibold tracking-wide"
                      />
                      <p className="text-xs leading-relaxed text-text-muted">
                        Thai mobile number (10 digits) or national ID (13 digits). Digits only —{' '}
                        <span className="font-medium text-text/90">{formatPromptPayDisplay(promptPayId) || '—'}</span>.
                      </p>
                    </div>

                    {/* Amount field */}
                    <div className="rounded-2xl border border-brand/20 bg-gradient-to-b from-brand/5 to-transparent p-4 dark:from-brand/10">
                      <Label htmlFor="pp-amt" className="text-sm font-medium text-text">
                        Amount to send (THB)
                      </Label>
                      <div className="mt-3 flex items-stretch gap-2">
                        <div className="relative min-w-0 flex-1">
                          <span className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-2xl font-semibold text-text-muted">
                            ฿
                          </span>
                          <Input
                            id="pp-amt"
                            type="number"
                            min={0}
                            step="0.01"
                            placeholder="0"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            className={[
                              'h-16 min-h-[4rem] rounded-xl border-border/80 bg-bg pl-11 pr-3 text-right text-3xl font-bold tabular-nums tracking-tight',
                              'shadow-inner [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none',
                            ].join(' ')}
                          />
                        </div>
                        <div className="flex h-16 w-11 shrink-0 flex-col gap-1">
                          <Button
                            type="button"
                            variant="outline"
                            className="h-full min-h-0 flex-1 rounded-lg border-border px-0 text-lg font-semibold leading-none"
                            onClick={() => bumpAmountBy(1)}
                            aria-label="Increase amount by 1 THB"
                          >
                            +
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            className="h-full min-h-0 flex-1 rounded-lg border-border px-0 text-lg font-semibold leading-none"
                            onClick={() => bumpAmountBy(-1)}
                            aria-label="Decrease amount by 1 THB"
                          >
                            −
                          </Button>
                        </div>
                      </div>
                      <p className="mb-2 mt-3 text-[11px] font-medium uppercase tracking-wide text-text-muted">
                        Quick add
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {AMOUNT_QUICK_ADD.map((d) => (
                          <Button
                            key={d}
                            type="button"
                            variant="secondary"
                            className="h-11 min-w-[4.5rem] flex-1 rounded-xl border border-border/60 bg-bg font-semibold hover:bg-surface-hover sm:flex-initial"
                            onClick={() => bumpAmountBy(d)}
                          >
                            +{d}
                          </Button>
                        ))}
                      </div>
                    </div>

                    {/* Fee summary */}
                    {parseAmountThb(amount) > 0 && (
                      <div className="space-y-2 rounded-xl border border-border/40 bg-bg px-4 py-3 text-sm">
                        <div className="flex justify-between">
                          <span className="text-text-muted">Amount</span>
                          <span className="tabular-nums">{formatThb(parseAmountThb(amount))} THB</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-text-muted">Network fee ({feePercent}%)</span>
                          <span className="tabular-nums">{formatThb(getFee())} THB</span>
                        </div>
                        <div className="h-px bg-border/60" />
                        <div className="flex justify-between font-semibold">
                          <span>Total deducted</span>
                          <span className="tabular-nums">{formatThb(getTotal())} THB</span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-3 pt-1 sm:flex-row">
                    <Button
                      type="button"
                      variant="outline"
                      className="h-12 flex-1 gap-2 rounded-xl"
                      onClick={handleScanAgain}
                    >
                      <RotateCcw className="h-4 w-4" />
                      Scan again
                    </Button>
                    <Button
                      type="button"
                      className="h-12 flex-1 gap-2 rounded-xl bg-brand text-base font-semibold shadow-lg shadow-brand/25 hover:bg-brand/90"
                      onClick={handleConfirmTransfer}
                    >
                      Confirm Transfer
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div id={FILE_SCANNER_ID} className="fixed left-0 top-0 h-px w-px overflow-hidden opacity-0" aria-hidden />
          </motion.div>
        </main>

        {/* Success modal */}
        <Dialog open={successModalOpen} onOpenChange={setSuccessModalOpen}>
          <DialogContent className="sm:max-w-md">
            <div className="flex flex-col items-center text-center">
              <motion.div
                className="relative mb-5 mt-2 flex h-24 w-24 items-center justify-center rounded-3xl bg-brand/15 ring-1 ring-brand/25"
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 3, ease: 'easeInOut', repeat: Infinity }}
              >
                <img
                  src={dragonIcon}
                  alt=""
                  className="h-18 w-18 object-contain drop-shadow-[0_8px_24px_rgba(249,115,22,0.35)]"
                />
              </motion.div>

              <DialogHeader className="mt-2 space-y-2 text-center sm:text-center">
                <DialogTitle className="text-2xl font-bold tracking-tight text-text">Transfer submitted!</DialogTitle>
                <DialogDescription className="text-base text-text-muted">
                  Your PromptPay transfer is processing. The amount is deducted from your wallet now.
                </DialogDescription>
              </DialogHeader>

              {successSnapshot && (
                <div className="mt-5 w-full space-y-3 rounded-xl border border-border/60 bg-bg/50 px-4 py-3 text-sm">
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
                    <span className="text-text-muted">To (PromptPay)</span>
                    <span className="font-medium tracking-wide text-text">{successSnapshot.destination_detail}</span>
                  </div>
                  <div className="flex justify-between gap-3 pt-0.5">
                    <span className="text-text-muted">Reference</span>
                    <span className="font-mono text-xs text-text">{successSnapshot.merchant_order_id}</span>
                  </div>
                </div>
              )}

              <DialogFooter className="mt-6 w-full flex-col gap-2 sm:flex-col">
                <Button
                  type="button"
                  className="h-12 w-full bg-brand text-base font-semibold shadow-lg shadow-brand/20 hover:bg-brand/90"
                  onClick={() => {
                    setSuccessModalOpen(false);
                    navigate('/dashboard');
                  }}
                >
                  Go to my wallet
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-12 w-full"
                  onClick={() => {
                    setSuccessModalOpen(false);
                    setReviewMode(false);
                    setPromptPayId('');
                    setAmount('');
                    cameraInitialised.current = false;
                    void startCameraScan();
                  }}
                >
                  Scan another QR
                </Button>
              </DialogFooter>
            </div>
          </DialogContent>
        </Dialog>
      </WalletLayout>
    </AuthGuard>
  );
}
