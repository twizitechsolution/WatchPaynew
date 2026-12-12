export const CRYPTO_WALLET_APPS = [
  { name: "Binance", logo: "/assets/img/crypto/binance.svg" },
  { name: "Trust Wallet", logo: "/assets/img/crypto/trustwallet.svg" },
  { name: "OKX", logo: "/assets/img/crypto/okx.svg" },
  { name: "MetaMask", logo: "/assets/img/crypto/metamask.svg" },
  { name: "Bybit", logo: "/assets/img/crypto/bybit.svg" },
  { name: "TronLink", logo: "/assets/img/crypto/tronlink.svg" },
  { name: "Bitget", logo: "/assets/img/crypto/bitget.svg" },
] as const;

export function getCryptoWalletLogo(walletApp?: string | null): string {
  const app = (walletApp || "").trim().toLowerCase();
  if (app.includes("binance")) return "/assets/img/crypto/binance.svg";
  if (app.includes("trust")) return "/assets/img/crypto/trustwallet.svg";
  if (app.includes("okx")) return "/assets/img/crypto/okx.svg";
  if (app.includes("metamask")) return "/assets/img/crypto/metamask.svg";
  if (app.includes("bybit")) return "/assets/img/crypto/bybit.svg";
  if (app.includes("tron")) return "/assets/img/crypto/tronlink.svg";
  if (app.includes("bitget")) return "/assets/img/crypto/bitget.svg";
  return "/assets/img/crypto/usdt-default.svg";
}

export function isCryptoAccountType(type?: string | null): boolean {
  return type === "USDT_TRC20" || type === "USDT_BEP20";
}

export function getCryptoNetworkLabel(type?: string | null): string {
  if (type === "USDT_TRC20") return "TRON (TRC20)";
  if (type === "USDT_BEP20") return "BSC (BEP20)";
  return "USDT";
}

export function getCryptoShortType(type?: string | null): string {
  if (type === "USDT_TRC20") return "USDT TRC20";
  if (type === "USDT_BEP20") return "USDT BEP20";
  return type || "USDT";
}
