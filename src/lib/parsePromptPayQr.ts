/** Parse Thai PromptPay / EMV merchant-presented QR payload (best-effort). */
export type ParsedPromptPayQr = {
  raw: string;
  promptPayId: string;
  amountThb: string | null;
};

/** EMV QR TLV: 2-char tag, 2-digit length, value (length in characters). */
function parseEmvTlv(payload: string): { tag: string; value: string }[] {
  const s = payload.replace(/\s/g, '');
  const out: { tag: string; value: string }[] = [];
  let i = 0;
  while (i + 4 <= s.length) {
    const tag = s.slice(i, i + 2);
    const len = parseInt(s.slice(i + 2, i + 4), 10);
    if (Number.isNaN(len) || len < 0) break;
    if (i + 4 + len > s.length) break;
    const value = s.slice(i + 4, i + 4 + len);
    out.push({ tag, value });
    i += 4 + len;
  }
  return out;
}

/**
 * EMV Thai PromptPay wallet IDs (tag 29 → sub 01) often use:
 * - **13 digits** `0066` + **9-digit** NSN (no leading 0), e.g. `006639025653` → `0939025653`
 * - **11 digits** `66` + 9-digit NSN → domestic `0` + NSN
 */
export function normalizePromptPayId(raw: string): string {
  let d = raw.replace(/\D/g, '');
  if (!d) return '';

  if (d.length === 13 && d.startsWith('0066')) {
    const nsn = d.slice(4);
    if (/^\d{9}$/.test(nsn)) {
      return `0${nsn}`;
    }
  }

  if (d.length > 13 && d.startsWith('0066')) {
    d = d.slice(2);
  }

  if (d.length === 11 && d.startsWith('66')) {
    const nsn = d.slice(2);
    if (/^\d{9}$/.test(nsn) && /^0[689]\d{8}$/.test(`0${nsn}`)) {
      return `0${nsn}`;
    }
  }

  return d;
}

/** Tag 29 → nested TLV; sub-tag 01 = PromptPay wallet ID (BOT EMV Thailand). */
function extractPromptPayFromTag29(tag29Value: string): string {
  const nested = parseEmvTlv(tag29Value);
  const sub01 = nested.find((x) => x.tag === '01');
  if (sub01?.value) {
    return normalizePromptPayId(sub01.value);
  }
  return '';
}

function extractAmountFromTag54(tag54Value: string): string | null {
  const v = tag54Value.trim();
  const n = parseFloat(v);
  if (!Number.isFinite(n) || n < 0) return null;
  return n.toString();
}

/** Thai mobile domestic inside larger text */
function findDomesticMobile(s: string): string | null {
  const m = s.match(/(?:^|[^\d])(0[689]\d{8})(?:[^\d]|$)/);
  return m ? m[1] : null;
}

export function parsePromptPayQr(decodedText: string): ParsedPromptPayQr {
  const trimmed = decodedText.trim();

  let promptPayId = '';
  let amountThb: string | null = null;

  // 1) Structured EMV TLV (bank PromptPay / Thai QR Payment)
  if (/^\d/.test(trimmed) && trimmed.length >= 20) {
    const outer = parseEmvTlv(trimmed);
    const t29 = outer.find((x) => x.tag === '29');
    if (t29?.value) {
      const from29 = extractPromptPayFromTag29(t29.value);
      if (from29) {
        promptPayId = from29;
      }
    }
    const t54 = outer.find((x) => x.tag === '54');
    if (t54?.value) {
      amountThb = extractAmountFromTag54(t54.value);
    }
  }

  // 2) Raw EMV substring: 0066 + 9-digit NSN embedded in payload (tag 29 / sub 01)
  if (!promptPayId) {
    const emv66 = trimmed.match(/0066(\d{9})(?!\d)/);
    if (emv66) {
      promptPayId = normalizePromptPayId(`0066${emv66[1]}`);
    }
  }

  // 3) Legacy EMV substring patterns (older parsers)
  if (!promptPayId) {
    const legacy = trimmed.match(/01\d{2}11\d{2}(\d{10,13})/);
    if (legacy) {
      promptPayId = normalizePromptPayId(legacy[1]);
    }
  }

  // 4) Mobile number as distinct substring (clear boundaries)
  if (!promptPayId) {
    const mobile = findDomesticMobile(trimmed);
    if (mobile) {
      promptPayId = normalizePromptPayId(mobile);
    }
  }
  // 5) Payload is only digits / spaces (not a long EMV blob)
  if (!promptPayId) {
    const d = trimmed.replace(/\D/g, '');
    const hasNonDigitExceptSpace = /[^\d\s]/.test(trimmed);
    if (!hasNonDigitExceptSpace && (d.length === 10 || d.length === 13)) {
      promptPayId = normalizePromptPayId(d);
    }
  }

  // 6) Amount fallback regex
  if (!amountThb) {
    const amountMatch = trimmed.match(/54\d{2}(\d+\.?\d*)/);
    if (amountMatch) {
      const n = parseFloat(amountMatch[1]);
      if (Number.isFinite(n)) {
        amountThb = n.toString();
      }
    }
  }

  return { raw: trimmed, promptPayId, amountThb };
}

/** Thai PromptPay: mobile 10 digits (0xxxxxxxxx) or national ID 13 digits. */
export function isValidPromptPayId(digitsOnly: string): boolean {
  if (!/^\d+$/.test(digitsOnly)) return false;
  if (digitsOnly.length === 10) {
    return /^0[689]\d{8}$/.test(digitsOnly);
  }
  if (digitsOnly.length === 13) {
    return /^[1-8]\d{12}$/.test(digitsOnly);
  }
  return false;
}

/** Plain digits for UI (no dashes) — matches PromptPay / bank entry style */
export function formatPromptPayDisplay(digits: string): string {
  return digits.replace(/\D/g, '');
}
