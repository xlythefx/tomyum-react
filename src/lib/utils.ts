import { format } from "date-fns";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

function toDate(input: Date | string | number): Date {
  return input instanceof Date ? input : new Date(input);
}

/** e.g. feb 03, 2003 */
export function formatDisplayDate(input: Date | string | number): string {
  const d = toDate(input);
  const month = format(d, "MMM").toLowerCase();
  return `${month} ${format(d, "dd, yyyy")}`;
}

/** e.g. feb 03, 2003, 3:45 PM */
export function formatDisplayDateTime(input: Date | string | number): string {
  const d = toDate(input);
  return `${formatDisplayDate(d)}, ${format(d, "h:mm a")}`;
}

const displayNumberFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** e.g. 100.00, 10.00, 1,000.00 */
export function formatDisplayNumber(value: number): string {
  return displayNumberFormatter.format(value);
}

/**
 * Shortens long decimal amounts in notification copy (e.g. 1.000000 → 1).
 * Leaves comma-formatted amounts (1,000.00) unchanged.
 */
/** Thai mobile (10) or national ID (13) — cap numeric digits for PromptPay fields. */
export const PROMPTPAY_MAX_DIGITS = 13;

export function clampPromptPayDigits(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, PROMPTPAY_MAX_DIGITS);
}

export function formatNotificationDecimals(text: string): string {
  return text.replace(/\b(\d+)\.(\d{3,})\b/g, (_match, intPart: string, frac: string) => {
    const n = Number(`${intPart}.${frac}`);
    if (Number.isNaN(n)) return _match;
    return n.toLocaleString(undefined, {
      maximumFractionDigits: 2,
      minimumFractionDigits: 0,
    });
  });
}

/** Laravel 422: email `unique` rule (incl. raw `validation.unique` when translations are missing). */
/** Bank / PromptPay row from API (`payment_methods`) — shown as withdrawal destinations in the UI. */
export type PaymentMethodLike = {
  method_type: 'bank_account' | 'promptpay';
  bank_name?: string;
  account_number?: string;
  promptpay_id?: string;
  is_default?: boolean;
};

/**
 * Short label for the default withdrawal account (bank name + last 4, or PromptPay + last digits).
 */
export function formatDefaultWithdrawalAccountLabel(m: PaymentMethodLike | null | undefined): string {
  if (!m) return '';
  if (m.method_type === 'promptpay') {
    const raw = (m.promptpay_id ?? '').replace(/\D/g, '');
    const tail = raw.length >= 4 ? raw.slice(-4) : raw;
    return tail ? `PromptPay · ${tail}` : 'PromptPay';
  }
  const bank = (m.bank_name ?? '').trim() || 'Bank account';
  const acct = (m.account_number ?? '').replace(/\s/g, '');
  const tail = acct.length >= 4 ? acct.slice(-4) : acct;
  return tail ? `${bank} · ${tail}` : bank;
}

export function isDuplicateEmailRegistrationError(
  errors?: Record<string, string[] | string>,
  topLevelMessage?: string
): boolean {
  const raw = errors?.email;
  if (raw !== undefined) {
    const text = String(Array.isArray(raw) ? raw[0] : raw).toLowerCase();
    if (
      text.includes("validation.unique") ||
      text.includes("already been taken") ||
      text.includes("has already been taken")
    ) {
      return true;
    }
  }
  const tl = (topLevelMessage ?? "").toLowerCase();
  return tl.includes("validation.unique");
}
