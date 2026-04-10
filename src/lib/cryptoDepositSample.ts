export type DepositCoinId = "btc" | "eth" | "sol" | "usdc" | "usdt";

/** Supported networks for USDC / USDT. */
export type StableChainId =
  | "eth-erc20"
  | "sol-spl"
  | "arbitrum"
  | "optimism"
  | "base"
  | "tron-trc20";

const hexBytes = (n: number) =>
  Array.from(crypto.getRandomValues(new Uint8Array(n)))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

const BASE58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
function randomBase58(length: number) {
  let s = "";
  for (let i = 0; i < length; i++) {
    s += BASE58[Math.floor(Math.random() * BASE58.length)];
  }
  return s;
}

/** Tron mainnet-style sample (T + base58). */
function randomTronAddress(): string {
  return "T" + randomBase58(33);
}

export const DEPOSIT_COINS: { id: DepositCoinId; label: string; symbol: string }[] = [
  { id: "btc", label: "Bitcoin", symbol: "BTC" },
  { id: "eth", label: "Ethereum", symbol: "ETH" },
  { id: "sol", label: "Solana", symbol: "SOL" },
  { id: "usdc", label: "USD Coin", symbol: "USDC" },
  { id: "usdt", label: "Tether", symbol: "USDT" },
];

/** USDC: order shown in UI (Ethereum-first). */
export const USDC_CHAIN_IDS: StableChainId[] = [
  "eth-erc20",
  "sol-spl",
  "arbitrum",
  "optimism",
  "base",
];

/** USDT: TRC20 first (default); then EVM + Solana. */
export const USDT_CHAIN_IDS: StableChainId[] = [
  "tron-trc20",
  "eth-erc20",
  "sol-spl",
  "arbitrum",
  "optimism",
  "base",
];

export function chainsForStableCoin(coinId: DepositCoinId): StableChainId[] {
  if (coinId === "usdc") return USDC_CHAIN_IDS;
  if (coinId === "usdt") return USDT_CHAIN_IDS;
  return [];
}

export function defaultStableChainForCoin(coinId: DepositCoinId): StableChainId {
  if (coinId === "usdt") return "tron-trc20";
  return "eth-erc20";
}

/** Rich card copy for network selection (USDC-focused where specified). */
export function getNetworkCardContent(
  coinId: "usdc" | "usdt",
  chainId: StableChainId
): { title: string; lines: string[] } {
  const usdcEthereum: { title: string; lines: string[] } = {
    title: "Ethereum (ERC-20)",
    lines: [
      "🧠 Main liquidity hub",
      "💸 High fees, but most trusted",
      "👉 Used for institutions & major DeFi",
    ],
  };
  const usdcSolana: { title: string; lines: string[] } = {
    title: "Solana",
    lines: [
      "⚡ Very fast, very cheap",
      "📈 Popular for trading + payments",
      "👉 Used by Visa + retail flows",
    ],
  };
  const usdcArbitrum: { title: string; lines: string[] } = {
    title: "Arbitrum (Layer 2)",
    lines: ["🚀 Cheap ETH scaling", "🔥 Huge DeFi ecosystem", "👉 Best for serious DeFi users"],
  };
  const usdcOptimism: { title: string; lines: string[] } = {
    title: "Optimism (OP Mainnet)",
    lines: ["🧩 Another ETH Layer 2", "🧠 Strong dev ecosystem"],
  };
  const usdcBase: { title: string; lines: string[] } = {
    title: "Base (Coinbase L2)",
    lines: [
      "🏦 Backed by Coinbase",
      "📱 Focus on consumer apps",
      "👉 Growing fast in 2026",
    ],
  };

  const usdtTron: { title: string; lines: string[] } = {
    title: "Tron (TRC20)",
    lines: [
      "⚡ Very low fees for USDT transfers",
      "🌐 Widely used for exchange deposits & withdrawals",
      "👉 Default network for many USDT wallets",
    ],
  };

  if (coinId === "usdc") {
    switch (chainId) {
      case "eth-erc20":
        return usdcEthereum;
      case "sol-spl":
        return usdcSolana;
      case "arbitrum":
        return usdcArbitrum;
      case "optimism":
        return usdcOptimism;
      case "base":
        return usdcBase;
      default:
        return { title: chainId, lines: [] };
    }
  }

  // USDT — same EVM / Sol / Base blurbs; Tron is default & distinct
  switch (chainId) {
    case "tron-trc20":
      return usdtTron;
    case "eth-erc20":
      return usdcEthereum;
    case "sol-spl":
      return usdcSolana;
    case "arbitrum":
      return usdcArbitrum;
    case "optimism":
      return usdcOptimism;
    case "base":
      return usdcBase;
    default:
      return { title: chainId, lines: [] };
  }
}

export function isStableCoin(coinId: DepositCoinId): boolean {
  return coinId === "usdc" || coinId === "usdt";
}

function evmSampleAddress(): string {
  return `0x${hexBytes(20)}`;
}

/** Demo sample addresses (not valid on-chain). */
export function generateSampleDepositAddress(
  coinId: DepositCoinId,
  stableChain: StableChainId = "eth-erc20"
): string {
  switch (coinId) {
    case "btc":
      return `bc1q${hexBytes(18)}`;
    case "eth":
      return evmSampleAddress();
    case "sol":
      return randomBase58(44);
    case "usdc":
    case "usdt":
      switch (stableChain) {
        case "eth-erc20":
        case "arbitrum":
        case "optimism":
        case "base":
          return evmSampleAddress();
        case "sol-spl":
          return randomBase58(44);
        case "tron-trc20":
          return randomTronAddress();
        default:
          return evmSampleAddress();
      }
    default:
      return evmSampleAddress();
  }
}

export function depositQrPayload(
  coinId: DepositCoinId,
  address: string,
  stableChain: StableChainId = "eth-erc20"
): string {
  if (coinId === "btc") return `bitcoin:${address}`;
  if (coinId === "eth") return `ethereum:${address}`;
  if (coinId === "sol") return `solana:${address}`;
  if (coinId === "usdc" || coinId === "usdt") {
    switch (stableChain) {
      case "eth-erc20":
      case "arbitrum":
      case "optimism":
      case "base":
        return `ethereum:${address}`;
      case "sol-spl":
        return `solana:${address}`;
      case "tron-trc20":
        return address;
      default:
        return address;
    }
  }
  return address;
}

export function qrCodeDataUrl(payload: string, size = 240): string {
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(payload)}`;
}

const CHAIN_LABEL: Record<StableChainId, string> = {
  "eth-erc20": "Ethereum (ERC-20)",
  "sol-spl": "Solana (SPL)",
  arbitrum: "Arbitrum",
  optimism: "Optimism",
  base: "Base",
  "tron-trc20": "Tron (TRC20)",
};

export function depositQrCaption(
  coinId: DepositCoinId,
  stableChain: StableChainId = "eth-erc20"
): string {
  const coin = DEPOSIT_COINS.find((c) => c.id === coinId);
  if (coinId === "btc") return `${coin?.symbol} · Bitcoin Mainnet`;
  if (coinId === "eth") return `${coin?.symbol} · Ethereum Mainnet`;
  if (coinId === "sol") return `${coin?.symbol} · Solana Mainnet`;
  const chain = CHAIN_LABEL[stableChain];
  return `${coin?.symbol} · ${chain}`;
}
