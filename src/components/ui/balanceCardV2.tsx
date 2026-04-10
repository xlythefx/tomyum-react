import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { MetalScanCircleButton } from '@/components/ui/metalScanCircle';
import { useTheme } from '@/contexts/ThemeContext';

const CARD_SHINE_DURATION_S = 0.55;
const CARD_SHINE_LOOP_S = 3;

const fmtBaht = (n: number) =>
  new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);

const fmtUsd = (n: number) =>
  new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);

export type BalanceCardV2Props = {
  className?: string;
  /** Small label above the balance (e.g. "Portfolio"). */
  title?: string;
  /** Balance in THB / BAHT. */
  balanceBaht: number;
  /**
   * THB per 1 USD (e.g. `customer_thb_per_usd` from `/fx/usd-thb`).
   * When set, the USD equivalent line is `balanceBaht / thbPerUsd`.
   */
  thbPerUsd?: number | null;
  loading?: boolean;
  /** Highlights the Scan FAB (e.g. current route is scan-to-pay). */
  scanActive?: boolean;
  onReceive?: () => void;
  onSend?: () => void;
  onScan?: () => void;
  /** Optional slot above the action pill (not shown in reference). */
  accessory?: ReactNode;
};

export function BalanceCardV2({
  className,
  title = 'Portfolio',
  balanceBaht,
  thbPerUsd,
  loading = false,
  scanActive = false,
  onReceive,
  onSend,
  onScan,
  accessory,
}: BalanceCardV2Props) {
  const { resolvedDark } = useTheme();
  const usdOk = thbPerUsd != null && thbPerUsd > 0;
  const usdEquivalent = usdOk ? balanceBaht / thbPerUsd : null;

  const shineTransition = {
    duration: CARD_SHINE_DURATION_S,
    repeat: Infinity,
    repeatDelay: Math.max(0, CARD_SHINE_LOOP_S - CARD_SHINE_DURATION_S),
    ease: [0.22, 0.03, 0.16, 1] as const,
  };

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-3xl border border-border/80 p-6 shadow-[0_4px_28px_-6px_rgba(0,0,0,0.08)] ring-1 ring-brand/10 dark:border-border/60 dark:shadow-[0_8px_44px_-12px_rgba(0,0,0,0.65)] dark:ring-brand/15',
        className,
      )}
    >
      {/* Base mesh gradient */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-teal-500/[0.08] via-surface to-brand/[0.14] dark:from-brand/[0.2] dark:via-surface dark:to-orange-950/[0.38]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_120%_80%_at_50%_-20%,rgba(20,184,166,0.14),transparent_55%)] dark:bg-[radial-gradient(ellipse_100%_70%_at_50%_-10%,rgba(249,115,22,0.2),transparent_50%)]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_100%_100%,rgba(251,146,60,0.06),transparent_45%)] dark:bg-[radial-gradient(ellipse_60%_45%_at_100%_100%,rgba(234,88,12,0.12),transparent_50%)]"
        aria-hidden
      />

      {/* Light-mode shine */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden dark:hidden">
        <motion.div
          className="absolute inset-y-[-35%] w-[55%] opacity-90"
          style={{
            left: '-35%',
            background:
              'linear-gradient(100deg, transparent 0%, rgba(255,255,255,0.03) 25%, rgba(204,251,241,0.55) 42%, rgba(255,255,255,0.75) 50%, rgba(45,212,191,0.35) 58%, transparent 100%)',
            filter: 'blur(1px)',
          }}
          animate={{ left: ['-40%', '145%'] }}
          transition={shineTransition}
        />
      </div>
      {/* Dark-mode shine (warmer) */}
      <div className="pointer-events-none absolute inset-0 hidden overflow-hidden dark:block">
        <motion.div
          className="absolute inset-y-[-35%] w-[50%] opacity-80"
          style={{
            left: '-35%',
            background:
              'linear-gradient(100deg, transparent 0%, rgba(124,45,18,0.08) 22%, rgba(254,215,170,0.35) 45%, rgba(255,255,255,0.2) 50%, rgba(251,146,60,0.25) 55%, transparent 100%)',
            filter: 'blur(1.5px)',
          }}
          animate={{ left: ['-40%', '145%'] }}
          transition={shineTransition}
        />
      </div>

      {/* Subtle edge gloss */}
      <div
        className="pointer-events-none absolute inset-0 rounded-3xl shadow-[inset_0_1px_0_0_rgba(255,255,255,0.12)] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]"
        aria-hidden
      />

      <div className="relative z-10 text-center">
        <p className="text-sm font-medium text-text-muted">{title}</p>

        <div className="mt-3 min-h-[3.25rem]">
          {loading ? (
            <div className="mx-auto flex max-w-xs flex-col items-center gap-2">
              <div className="h-10 w-48 animate-pulse rounded-lg bg-border/80" />
              <div className="h-5 w-36 animate-pulse rounded bg-border/80" />
            </div>
          ) : (
            <>
              <p className="text-4xl font-bold tabular-nums tracking-tight text-text sm:text-5xl">
                {fmtBaht(balanceBaht)}{' '}
                <span className="text-2xl font-semibold text-text-muted sm:text-3xl">BAHT</span>
              </p>
              <p className="mt-1 text-base tabular-nums text-text-muted sm:text-lg">
                {usdEquivalent != null ? (
                  <>
                    {fmtUsd(usdEquivalent)} <span className="font-medium">USD</span>
                  </>
                ) : (
                  <span className="text-text-muted/80">— USD</span>
                )}
              </p>
            </>
          )}
        </div>
      </div>

      {accessory}

      {/* Receive | Send pill — light: green glass + shine; dark: black bar */}
      <div
        className={cn(
          'relative z-10 mx-auto mt-10 max-w-md overflow-visible',
          loading && 'pointer-events-none opacity-60',
        )}
      >
        <motion.div
          className={cn(
            'relative overflow-hidden rounded-full',
            !resolvedDark &&
              'ring-2 ring-emerald-400/45 ring-offset-2 ring-offset-surface shadow-[inset_0_1px_0_rgba(255,255,255,0.95)]',
            resolvedDark && 'ring-2 ring-orange-500/40 ring-offset-2 ring-offset-bg',
          )}
          animate={
            resolvedDark
              ? {
                  boxShadow: [
                    '0 4px 26px rgba(234,88,12,0.22), 0 0 0 1px rgba(251,146,60,0.35)',
                    '0 10px 44px rgba(249,115,22,0.4), 0 0 0 1px rgba(253,186,116,0.5)',
                    '0 4px 26px rgba(234,88,12,0.22), 0 0 0 1px rgba(251,146,60,0.35)',
                  ],
                }
              : {
                  boxShadow: [
                    '0 4px 22px rgba(16,185,129,0.14), 0 0 0 1px rgba(167,243,208,0.55), inset 0 1px 0 rgba(255,255,255,0.95)',
                    '0 8px 36px rgba(16,185,129,0.28), 0 0 0 1px rgba(52,211,153,0.45), inset 0 1px 0 rgba(255,255,255,0.95)',
                    '0 4px 22px rgba(16,185,129,0.14), 0 0 0 1px rgba(167,243,208,0.55), inset 0 1px 0 rgba(255,255,255,0.95)',
                  ],
                }
          }
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        >
          {!resolvedDark && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-full">
              <motion.div
                className="absolute inset-y-[-25%] w-[48%] opacity-80"
                style={{
                  left: '-25%',
                  background:
                    'linear-gradient(98deg, transparent 0%, rgba(209,250,229,0.4) 28%, rgba(255,255,255,0.85) 48%, rgba(167,243,208,0.65) 58%, transparent 100%)',
                  filter: 'blur(0.75px)',
                }}
                animate={{ left: ['-35%', '140%'] }}
                transition={shineTransition}
              />
            </div>
          )}

          {resolvedDark && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-full">
              <motion.div
                className="absolute inset-y-[-25%] w-[50%] opacity-75"
                style={{
                  left: '-30%',
                  background:
                    'linear-gradient(98deg, transparent 0%, rgba(124,45,18,0.35) 22%, rgba(254,215,170,0.45) 45%, rgba(255,255,255,0.18) 50%, rgba(251,146,60,0.35) 58%, transparent 100%)',
                  filter: 'blur(1px)',
                }}
                animate={{ left: ['-40%', '145%'] }}
                transition={shineTransition}
              />
            </div>
          )}

          <div
            className={cn(
              'relative flex h-14 items-stretch rounded-full shadow-inner',
              resolvedDark
                ? 'bg-black ring-1 ring-orange-500/35'
                : 'border border-emerald-400/50 bg-gradient-to-b from-white to-emerald-50/95',
            )}
          >
            <button
              type="button"
              onClick={onReceive}
              className={cn(
                'relative z-10 flex flex-1 items-center justify-center gap-2 rounded-l-full pl-5 text-sm font-semibold transition-colors',
                resolvedDark
                  ? 'text-white hover:bg-white/10 active:bg-white/15'
                  : 'text-emerald-700 hover:bg-emerald-500/15 active:bg-emerald-500/25',
              )}
            >
              <ArrowDown className="h-4 w-4 shrink-0" strokeWidth={2.25} />
              Receive
            </button>
            <div className="w-[4.25rem] shrink-0 sm:w-[4.5rem]" aria-hidden />
            <button
              type="button"
              onClick={onSend}
              className={cn(
                'relative z-10 flex flex-1 items-center justify-center gap-2 rounded-r-full pr-5 text-sm font-semibold transition-colors',
                resolvedDark
                  ? 'text-white hover:bg-white/10 active:bg-white/15'
                  : 'text-emerald-700 hover:bg-emerald-500/15 active:bg-emerald-500/25',
              )}
            >
              Send
              <ArrowUp className="h-4 w-4 shrink-0" strokeWidth={2.25} />
            </button>
          </div>
        </motion.div>

        <div className="absolute left-1/2 top-0 z-20 -translate-x-1/2 -translate-y-1/2">
          <MetalScanCircleButton
            type="button"
            aria-label="Scan"
            className="h-[3.35rem] w-[3.35rem] shadow-xl ring-offset-surface dark:ring-offset-bg"
            iconClassName="h-[1.65rem] w-[1.65rem]"
            active={scanActive}
            onClick={onScan}
          />
        </div>
      </div>
    </div>
  );
}
