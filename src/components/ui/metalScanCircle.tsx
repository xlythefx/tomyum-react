import type { CSSProperties } from 'react';
import { QrCode } from 'lucide-react';
import { motion, type HTMLMotionProps } from 'framer-motion';
import { cn } from '@/lib/utils';

export const METAL_SCAN_SHINE_DURATION_S = 0.5;
export const METAL_SCAN_SHINE_LOOP_S = 3;

/** Light mode — green + light blue metal */
const shellStyleLight: CSSProperties = {
  background:
    'linear-gradient(145deg, #14532d 0%, #0f766e 14%, #059669 32%, #2dd4bf 46%, #67e8f9 52%, #22c55e 68%, #166534 88%, #134e4a 100%)',
  boxShadow:
    'inset 0 2px 5px rgba(255,255,255,0.42), inset 0 -4px 10px rgba(0,0,0,0.12), 0 8px 26px rgba(13,148,136,0.38)',
};

/** Dark mode — warm orange metal (bottom bar Scan + matching CTAs) */
const shellStyleDark: CSSProperties = {
  background:
    'linear-gradient(145deg, #7c2d12 0%, #c2410c 18%, #ea580c 40%, #f97316 52%, #9a3412 78%, #431407 100%)',
  boxShadow:
    'inset 0 2px 4px rgba(255,255,255,0.22), inset 0 -3px 8px rgba(0,0,0,0.35), 0 8px 24px rgba(234,88,12,0.42)',
};

/** Same gradient / glow as `shellStyleDark` — use for full-width buttons */
/* eslint-disable react-refresh/only-export-components -- tokens consumed outside this UI module */
export const scanOrangeMetalGradient = shellStyleDark.background as string;
export const scanOrangeMetalBoxShadow = shellStyleDark.boxShadow as string;
/* eslint-enable react-refresh/only-export-components */

const metalRingClass =
  'ring-2 ring-teal-400/45 ring-offset-2 ring-offset-surface dark:ring-orange-400/35 dark:ring-offset-bg';

const activePulse = {
  animate: { scale: [1, 1.035, 1] },
  transition: {
    duration: 2.2,
    repeat: Infinity,
    ease: 'easeInOut' as const,
  },
};

type MetalScanCircleBaseProps = {
  active?: boolean;
  className?: string;
  iconClassName?: string;
  strokeWidth?: number;
};

function MetalShellFills() {
  return (
    <>
      <div
        className="pointer-events-none absolute inset-0 rounded-full dark:hidden"
        style={shellStyleLight}
      />
      <div
        className="pointer-events-none absolute inset-0 hidden rounded-full dark:block"
        style={shellStyleDark}
      />
    </>
  );
}

function MetalScanGlint() {
  return (
    <>
      <div
        className="pointer-events-none absolute inset-0 rounded-full opacity-55 dark:hidden"
        style={{
          background:
            'radial-gradient(ellipse 88% 68% at 30% 20%, rgba(187,247,208,0.75), rgba(103,232,249,0.35), transparent 58%)',
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 hidden rounded-full opacity-45 dark:block"
        style={{
          background:
            'radial-gradient(ellipse 85% 65% at 32% 22%, rgba(255,237,213,0.55), transparent 55%)',
        }}
      />
    </>
  );
}

function MetalScanShineSweep() {
  const transition = {
    duration: METAL_SCAN_SHINE_DURATION_S,
    repeat: Infinity,
    repeatDelay: Math.max(0, METAL_SCAN_SHINE_LOOP_S - METAL_SCAN_SHINE_DURATION_S),
    ease: [0.2, 0.05, 0.15, 1],
  } as const;

  return (
    <>
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-full dark:hidden">
        <motion.div
          className="absolute inset-y-[-20%] w-[52%] will-change-transform"
          style={{
            left: '-40%',
            background:
              'linear-gradient(95deg, transparent 0%, rgba(6,78,59,0.18) 22%, rgba(187,247,208,0.88) 40%, rgba(255,255,255,0.75) 49%, rgba(103,232,249,0.72) 54%, rgba(20,184,166,0.45) 66%, rgba(21,128,61,0.2) 78%, transparent 100%)',
            filter: 'blur(0.35px)',
          }}
          animate={{ left: ['-45%', '145%'] }}
          transition={transition}
        />
      </div>
      <div className="pointer-events-none absolute inset-0 hidden overflow-hidden rounded-full dark:block">
        <motion.div
          className="absolute inset-y-[-20%] w-[52%] will-change-transform"
          style={{
            left: '-40%',
            background:
              'linear-gradient(95deg, transparent 0%, rgba(124,45,18,0.15) 28%, rgba(254,243,199,0.92) 46%, rgba(255,255,255,0.55) 50%, rgba(251,146,60,0.45) 54%, rgba(124,45,18,0.2) 72%, transparent 100%)',
            filter: 'blur(0.35px)',
          }}
          animate={{ left: ['-45%', '145%'] }}
          transition={transition}
        />
      </div>
    </>
  );
}

function MetalScanIcon({
  iconClassName = 'h-[1.6rem] w-[1.6rem]',
  strokeWidth = 2.25,
}: Pick<MetalScanCircleBaseProps, 'iconClassName' | 'strokeWidth'>) {
  return (
    <QrCode
      className={cn(
        'relative z-10 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)] dark:text-amber-50 dark:drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]',
        iconClassName,
      )}
      strokeWidth={strokeWidth}
    />
  );
}

const shellBaseClass = 'relative flex items-center justify-center rounded-full shadow-lg outline-none';

/** Non-interactive metal disc — wrap in your own `<button>` (e.g. balance card grid). */
export function MetalScanCircleDiv({
  active = false,
  className,
  iconClassName,
  strokeWidth = 2.25,
}: MetalScanCircleBaseProps) {
  return (
    <motion.div
      className={cn(shellBaseClass, metalRingClass, className)}
      animate={active ? activePulse.animate : { scale: 1 }}
      transition={active ? activePulse.transition : undefined}
    >
      <MetalShellFills />
      <MetalScanGlint />
      <MetalScanShineSweep />
      <MetalScanIcon iconClassName={iconClassName} strokeWidth={strokeWidth} />
    </motion.div>
  );
}

export type MetalScanCircleButtonProps = MetalScanCircleBaseProps &
  Omit<HTMLMotionProps<'button'>, keyof MetalScanCircleBaseProps | 'children'>;

/** Light: green + light blue metal + teal ring. Dark: orange metal (bottom bar + card). */
export function MetalScanCircleButton({
  active = false,
  className,
  iconClassName,
  strokeWidth = 2.25,
  ...btnProps
}: MetalScanCircleButtonProps) {
  return (
    <motion.button
      type="button"
      className={cn(shellBaseClass, metalRingClass, className)}
      whileTap={{ scale: 0.92 }}
      animate={active ? activePulse.animate : { scale: 1 }}
      transition={active ? activePulse.transition : undefined}
      {...btnProps}
    >
      <MetalShellFills />
      <MetalScanGlint />
      <MetalScanShineSweep />
      <MetalScanIcon iconClassName={iconClassName} strokeWidth={strokeWidth} />
    </motion.button>
  );
}
