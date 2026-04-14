import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

const DEFAULT_QUICK_ADD = [10, 50, 100] as const;

/** Parse a THB amount string (commas allowed). */
export function parseThbAmountInput(raw: string): number {
  const t = raw.trim().replace(/,/g, '');
  if (t === '') return 0;
  const n = Number.parseFloat(t);
  return Number.isFinite(n) ? n : 0;
}

/** Format a number for controlled THB input display. */
export function formatThbAmountInput(n: number): string {
  if (!Number.isFinite(n) || n < 0) return '';
  const r = Math.round(n * 100) / 100;
  if (Number.isInteger(r)) return String(r);
  return r.toFixed(2);
}

export interface ThbAmountFieldProps {
  id?: string;
  /** Field label (e.g. "Amount to send (THB)" or "Amount (THB)") */
  label: ReactNode;
  value: string;
  onValueChange: (value: string) => void;
  /** Shown next to quick-add buttons */
  quickAddLabel?: string;
  quickAddValues?: readonly number[];
  showQuickAdd?: boolean;
  /** Extra class on the outer bordered card */
  className?: string;
}

/**
 * THB amount entry: baht symbol, large numeric input, ±1 steppers, optional quick-add chips.
 * Used by Scan-to-pay and Withdraw for a consistent experience.
 */
export function ThbAmountField({
  id = 'thb-amount',
  label,
  value,
  onValueChange,
  quickAddLabel = 'Quick add',
  quickAddValues = DEFAULT_QUICK_ADD,
  showQuickAdd = true,
  className,
}: ThbAmountFieldProps) {
  const bumpBy = (delta: number) => {
    const next = Math.max(0, parseThbAmountInput(value) + delta);
    onValueChange(formatThbAmountInput(next));
  };

  return (
    <div
      className={cn(
        'rounded-2xl border border-brand/20 bg-gradient-to-b from-brand/5 to-transparent p-4 dark:from-brand/10',
        className,
      )}
    >
      <Label htmlFor={id} className="text-sm font-medium text-text">
        {label}
      </Label>
      <div className="mt-3 flex items-stretch gap-2">
        <div className="relative min-w-0 flex-1">
          <span className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-2xl font-semibold text-text-muted">
            ฿
          </span>
          <Input
            id={id}
            type="number"
            min={0}
            step="0.01"
            placeholder="0"
            value={value}
            onChange={(e) => onValueChange(e.target.value)}
            className={cn(
              'h-16 min-h-[4rem] rounded-xl border-border/80 bg-bg pl-11 pr-3 text-right text-3xl font-bold tabular-nums tracking-tight text-text',
              'shadow-inner [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none',
            )}
          />
        </div>
        <div className="flex h-16 w-11 shrink-0 flex-col gap-1">
          <Button
            type="button"
            variant="outline"
            className="h-full min-h-0 flex-1 rounded-lg border-border px-0 text-lg font-semibold leading-none"
            onClick={() => bumpBy(1)}
            aria-label="Increase amount by 1 THB"
          >
            +
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-full min-h-0 flex-1 rounded-lg border-border px-0 text-lg font-semibold leading-none"
            onClick={() => bumpBy(-1)}
            aria-label="Decrease amount by 1 THB"
          >
            −
          </Button>
        </div>
      </div>
      {showQuickAdd && quickAddValues.length > 0 ? (
        <>
          <p className="mb-2 mt-3 text-[11px] font-medium uppercase tracking-wide text-text-muted">{quickAddLabel}</p>
          <div className="flex flex-wrap gap-2">
            {quickAddValues.map((d) => (
              <Button
                key={d}
                type="button"
                variant="secondary"
                className="h-11 min-w-[4.5rem] flex-1 rounded-xl border border-border/60 bg-bg font-semibold hover:bg-surface-hover sm:flex-initial"
                onClick={() => bumpBy(d)}
              >
                +{d}
              </Button>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
