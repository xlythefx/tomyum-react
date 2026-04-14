import { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import dragonIcon from '@/assets/dragon-icon.png';

const ease = [0.22, 1, 0.36, 1] as const;

interface SplashScreenProps {
  /** When true the exit animation begins, then onExited fires. */
  ready: boolean;
  /** Called after the exit animation completes so the parent can unmount the splash. */
  onExited: () => void;
  /** Minimum time (ms) the splash stays visible even if `ready` flips early. Default 1400. */
  minDisplayMs?: number;
}

export function SplashScreen({ ready, onExited, minDisplayMs = 1400 }: SplashScreenProps) {
  const reduceMotion = useReducedMotion();
  const [minTimePassed, setMinTimePassed] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setMinTimePassed(true), minDisplayMs);
    return () => clearTimeout(id);
  }, [minDisplayMs]);

  const shouldDismiss = ready && minTimePassed;

  return (
    <AnimatePresence onExitComplete={onExited}>
      {!shouldDismiss && (
        <motion.div
          key="splash"
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-bg"
          exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.45, ease }}
        >
          {/* Ambient glow */}
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute left-1/2 top-[38%] h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br from-orange-500/25 via-amber-500/15 to-transparent blur-3xl sm:h-96 sm:w-96" />
            <div className="absolute bottom-0 left-0 right-0 h-1/3 bg-gradient-to-t from-orange-500/[0.07] to-transparent" />
          </div>

          <div className="relative flex flex-col items-center gap-6 px-6 sm:gap-8">
            {/* Dragon */}
            <motion.div
              initial={{ opacity: 0, scale: 0.8, y: 12 }}
              animate={{
                opacity: 1,
                scale: 1,
                y: 0,
              }}
              transition={{ duration: reduceMotion ? 0 : 0.6, ease }}
            >
              <motion.img
                src={dragonIcon}
                alt=""
                className="relative z-[1] h-32 w-32 object-contain drop-shadow-[0_6px_28px_hsl(var(--brand)/0.4)] sm:h-40 sm:w-40"
                width={160}
                height={160}
                animate={
                  reduceMotion
                    ? undefined
                    : { y: [0, -6, 0] }
                }
                transition={
                  reduceMotion
                    ? undefined
                    : { duration: 3, repeat: Infinity, ease: 'easeInOut' }
                }
              />
            </motion.div>

            {/* Brand */}
            <motion.div
              className="flex flex-col items-center gap-2"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.5, delay: reduceMotion ? 0 : 0.15, ease }}
            >
              <h1 className="bg-gradient-to-r from-orange-400 via-amber-400 to-orange-500 bg-clip-text text-4xl font-extrabold tracking-tight text-transparent sm:text-5xl">
                TomYum
              </h1>
              <p className="max-w-xs text-center text-sm font-medium leading-relaxed text-text-muted sm:text-base">
                Pay, receive &amp; exchange<br className="sm:hidden" /> THB&nbsp;&amp;&nbsp;Crypto
              </p>
            </motion.div>

            {/* Loading bar */}
            <motion.div
              className="relative h-1 w-40 overflow-hidden rounded-full bg-border/60 sm:w-52"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: reduceMotion ? 0 : 0.35, duration: reduceMotion ? 0 : 0.35 }}
            >
              <motion.div
                className="absolute inset-y-0 w-[45%] rounded-full bg-gradient-to-r from-transparent via-orange-500 to-transparent opacity-90"
                animate={reduceMotion ? undefined : { left: ['-45%', '100%'] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'linear' }}
              />
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
