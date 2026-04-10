import { useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Clock, Database, Mail, Shield, Sparkles, Zap } from 'lucide-react';
import dragonIcon from '@/assets/dragon-icon.png';
import tomyumLogo from '@/assets/tomyum-logo.png';
import { cn } from '@/lib/utils';

const ease = [0.22, 1, 0.36, 1] as const;

const improvements = [
  { icon: Shield, label: 'Enhanced security protocols' },
  { icon: Zap, label: 'Performance & reliability' },
  { icon: Database, label: 'Database & infrastructure' },
  { icon: Sparkles, label: 'New features shipping soon' },
];

const Maintenance = () => {
  const reduceMotion = useReducedMotion();

  const orbStyles = useMemo(
    () =>
      [...Array(6)].map(() => ({
        left: `${15 + Math.random() * 70}%`,
        top: `${10 + Math.random() * 80}%`,
        w: 120 + Math.random() * 180,
        delay: Math.random() * 4,
      })),
    [],
  );

  const floatTransition = reduceMotion
    ? undefined
    : { y: [0, -10, 0], rotate: [0, 1.5, -1.5, 0] };

  return (
    <div className="relative min-h-screen overflow-hidden bg-bg">
      {/* Atmospheric background */}
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_120%_80%_at_50%_-20%,hsl(var(--brand)/0.18),transparent_55%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_100%_100%,hsl(var(--brand)/0.12),transparent_50%)]" />
        <motion.div
          className="absolute -left-32 top-1/4 h-[28rem] w-[28rem] rounded-full bg-gradient-to-br from-orange-500/25 via-red-500/15 to-transparent blur-3xl"
          animate={
            reduceMotion
              ? undefined
              : { x: [0, 40, 0], y: [0, 24, 0], scale: [1, 1.08, 1] }
          }
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute -right-32 bottom-1/4 h-[26rem] w-[26rem] rounded-full bg-gradient-to-tl from-amber-500/20 via-orange-500/12 to-transparent blur-3xl"
          animate={
            reduceMotion
              ? undefined
              : { x: [0, -36, 0], y: [0, -20, 0], scale: [1, 1.1, 1] }
          }
          transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
        />
        {orbStyles.map((s, i) => (
          <motion.div
            key={i}
            className="absolute h-2 w-2 rounded-full bg-gradient-to-br from-amber-400/80 to-orange-600/60 shadow-[0_0_12px_hsl(var(--brand)/0.5)]"
            style={{ left: s.left, top: s.top, width: s.w * 0.02, height: s.w * 0.02 }}
            animate={
              reduceMotion
                ? undefined
                : { opacity: [0.2, 0.85, 0.2], y: [-8, 8, -8] }
            }
            transition={{ duration: 5 + i * 0.4, repeat: Infinity, delay: s.delay, ease: 'easeInOut' }}
          />
        ))}
        <div
          className="absolute inset-0 opacity-[0.35] [background-image:linear-gradient(hsl(var(--border)/0.35)_1px,transparent_1px),linear-gradient(90deg,hsl(var(--border)/0.35)_1px,transparent_1px)] [background-size:48px_48px]"
          aria-hidden
        />
      </div>

      <div className="relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col items-center justify-center gap-10 px-4 py-14 sm:gap-12 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-16 lg:py-20">
        {/* Dragon hero */}
        <motion.div
          className="relative flex shrink-0 flex-col items-center lg:items-start"
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.65, ease }}
        >
          <div className="relative">
            <div className="absolute inset-0 -m-6 rounded-full bg-gradient-to-br from-orange-500/30 via-amber-500/15 to-transparent blur-2xl" />
            <div className="absolute inset-0 -m-3 rounded-full ring-1 ring-orange-500/25 ring-offset-4 ring-offset-bg" />
            <motion.div
              className="relative mx-auto flex h-44 w-44 items-center justify-center sm:h-52 sm:w-52 lg:h-60 lg:w-60"
              animate={floatTransition}
              transition={
                reduceMotion
                  ? undefined
                  : { duration: 5, repeat: Infinity, ease: 'easeInOut' }
              }
            >
              <img
                src={dragonIcon}
                alt=""
                className="relative z-[1] h-full w-full max-w-[min(100%,15rem)] object-contain drop-shadow-[0_8px_32px_hsl(var(--brand)/0.45)]"
                width={240}
                height={240}
              />
            </motion.div>
          </div>
          <p className="mt-4 max-w-[14rem] text-center text-xs font-medium uppercase tracking-[0.2em] text-text-muted lg:text-left">
            TomYum is taking a breath
          </p>
        </motion.div>

        {/* Content card */}
        <motion.div
          className="w-full max-w-lg"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.08, ease }}
        >
          <div
            className={cn(
              'relative overflow-hidden rounded-3xl border border-border/60',
              'bg-surface/80 shadow-2xl shadow-black/20 backdrop-blur-xl',
              'ring-1 ring-border/40',
            )}
          >
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-orange-500/50 to-transparent" />
            <div className="p-8 sm:p-10">
              <div className="mb-8 flex items-center gap-3">
                <img src={tomyumLogo} alt="" className="h-10 w-10 shrink-0 rounded-xl shadow-md ring-1 ring-border/50" />
                <div className="min-w-0 text-left">
                  <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">TomYum</p>
                  <h1 className="bg-gradient-to-r from-orange-400 via-amber-400 to-orange-500 bg-clip-text text-2xl font-bold tracking-tight text-transparent sm:text-3xl">
                    We’ll be right back
                  </h1>
                </div>
              </div>

              <p className="mb-8 text-left text-base leading-relaxed text-text-muted">
                Scheduled maintenance is in progress so we can serve you better. Hang tight — the dragon’s
                guarding the vault while we upgrade things behind the scenes.
              </p>

              <div className="mb-8 rounded-2xl border border-border/50 bg-muted/30 p-5">
                <div className="mb-2 flex items-center gap-2 text-text">
                  <Clock className="h-4 w-4 shrink-0 text-orange-500" aria-hidden />
                  <span className="text-sm font-semibold">Estimated window</span>
                </div>
                <p className="text-lg font-bold tabular-nums text-orange-500">About 2–4 hours</p>
                <p className="mt-1 text-xs text-text-muted">Times may vary; we’ll bring services up as soon as we’re done.</p>
              </div>

              <div className="mb-8">
                <h2 className="mb-3 text-left text-sm font-semibold text-text">What we’re doing</h2>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {improvements.map(({ icon: Icon, label }) => (
                    <li
                      key={label}
                      className="flex items-start gap-2.5 rounded-xl border border-border/40 bg-bg/40 px-3 py-2.5 text-left text-sm text-text-muted"
                    >
                      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-orange-500/90" aria-hidden />
                      <span>{label}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-col items-stretch gap-3 border-t border-border/50 pt-6 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-center text-sm text-text-muted sm:text-left">Need help urgently?</p>
                <a
                  href="mailto:support@tomyam.com"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand/25 transition hover:bg-brand-hover"
                >
                  <Mail className="h-4 w-4" aria-hidden />
                  Contact support
                </a>
              </div>
            </div>

            {/* Bottom accent — indeterminate progress feel */}
            <div className="relative h-1 w-full overflow-hidden bg-muted/50">
              <motion.div
                className="absolute inset-y-0 w-[45%] bg-gradient-to-r from-transparent via-orange-500 to-transparent opacity-90"
                animate={reduceMotion ? undefined : { left: ['-45%', '100%'] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: 'linear' }}
              />
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-text-muted lg:text-left">
            Thank you for your patience.
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default Maintenance;
