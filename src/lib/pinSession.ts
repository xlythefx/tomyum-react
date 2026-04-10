/** Session-only unlock for wallet PIN (clears when the browser tab is closed). */
const KEY = 'tomyam_wallet_pin_unlocked';

export function setWalletPinUnlocked(): void {
  try {
    sessionStorage.setItem(KEY, '1');
  } catch {
    /* ignore */
  }
}

export function clearWalletPinUnlocked(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export function isWalletPinUnlocked(): boolean {
  try {
    return sessionStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}
