import type { ReactNode } from 'react';
import { Banknote, Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';

export const balanceCardV1Variants = {
  /** Matches current dashboard wallet card shell */
  default:
    'rounded-2xl border border-border bg-surface p-6 lg:p-8 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.08)] dark:shadow-[0_8px_40px_-12px_rgba(0,0,0,0.65)]',
  /** Tighter padding for dense layouts */
  compact:
    'rounded-xl border border-border bg-surface p-4 shadow-[0_2px_16px_-4px_rgba(0,0,0,0.08)] dark:shadow-[0_6px_28px_-8px_rgba(0,0,0,0.55)]',
  /** Borderless / flat — balance block only */
  minimal: 'rounded-2xl border-0 bg-transparent p-0 shadow-none',
} as const;

export type BalanceCardV1Variant = keyof typeof balanceCardV1Variants;

export type BalanceCardV1Props = {
  variant?: BalanceCardV1Variant;
  className?: string;
  /** Header line, e.g. "Total Portfolio Value" */
  title?: string;
  /** Main amount line (pre-formatted) */
  balance: React.ReactNode;
  loading?: boolean;
  balanceVisible?: boolean;
  onToggleVisibility?: () => void;
  showVisibilityToggle?: boolean;
  currencyLabel?: string;
  /** Extra classes for the balance heading */
  balanceClassName?: string;
  /** Region below the currency row (action buttons, etc.) */
  children?: ReactNode;
};

export function BalanceCardV1({
  variant = 'default',
  className,
  title = 'Total Portfolio Value',
  balance,
  loading = false,
  balanceVisible = true,
  onToggleVisibility,
  showVisibilityToggle = true,
  currencyLabel = 'Thailand Baht',
  balanceClassName,
  children,
}: BalanceCardV1Props) {
  const shell = balanceCardV1Variants[variant];

  return (
    <div className={cn(shell, className)}>
      <div className={cn(variant === 'compact' ? 'mb-4' : 'mb-6')}>
        <div className="flex items-start justify-between">
          <div>
            <div className="mb-1 flex items-center gap-2">
              <p
                className={cn(
                  'text-text-muted',
                  variant === 'compact' ? 'text-xs' : 'text-sm',
                )}
              >
                {title}
              </p>
              {showVisibilityToggle && onToggleVisibility && (
                <button
                  type="button"
                  onClick={onToggleVisibility}
                  className="p-1 text-text-muted transition-colors hover:text-brand"
                  aria-label={balanceVisible ? 'Hide balance' : 'Show balance'}
                >
                  {balanceVisible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </button>
              )}
            </div>
            <h2
              className={cn(
                'font-bold text-text',
                variant === 'compact' ? 'text-2xl lg:text-3xl' : 'text-3xl lg:text-4xl',
                balanceClassName,
              )}
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 animate-pulse rounded bg-border" />
                  <div className="h-10 w-32 animate-pulse rounded bg-border" />
                </div>
              ) : balanceVisible ? (
                balance
              ) : (
                <span className="text-text-muted">••••••</span>
              )}
            </h2>
            <div className="mt-2 flex items-center gap-2">
              <Banknote className="h-4 w-4 text-brand" />
              <span className="text-sm font-medium text-brand">{currencyLabel}</span>
            </div>
          </div>
        </div>
      </div>
      {children}
    </div>
  );
}
