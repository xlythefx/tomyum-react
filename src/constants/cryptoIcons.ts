import btcUrl from 'cryptocurrency-icons/svg/color/btc.svg?url';
import ethUrl from 'cryptocurrency-icons/svg/color/eth.svg?url';
import usdtUrl from 'cryptocurrency-icons/svg/color/usdt.svg?url';
import usdcUrl from 'cryptocurrency-icons/svg/color/usdc.svg?url';

export type SupportedCryptoId = 'BTC' | 'ETH' | 'USDT' | 'USDC';

export const CRYPTO_ICON_URL: Record<SupportedCryptoId, string> = {
  BTC: btcUrl,
  ETH: ethUrl,
  USDT: usdtUrl,
  USDC: usdcUrl,
};
