import { prisma } from "@/lib/prisma";

export const DEFAULT_COMMISSION_RATES: Record<string, number> = {
  SAVING: 12,
  CURRENT: 13,
  CORPORATE: 15,
  UPI: 12,
  USDT_TRC20: 14,
  USDT_BEP20: 14,
};

export const COMMISSION_RATE_KEYS = [
  "rate_SAVING",
  "rate_CURRENT",
  "rate_CORPORATE",
  "rate_UPI",
  "rate_USDT_TRC20",
  "rate_USDT_BEP20",
] as const;

export async function getCommissionRates(): Promise<Record<string, number>> {
  const rows = await prisma.systemSetting.findMany({
    where: { key: { in: [...COMMISSION_RATE_KEYS] } },
  });
  const map = new Map(rows.map((r) => [r.key, r.value]));

  return {
    SAVING: Number(map.get("rate_SAVING") || DEFAULT_COMMISSION_RATES.SAVING) || 12,
    CURRENT: Number(map.get("rate_CURRENT") || DEFAULT_COMMISSION_RATES.CURRENT) || 13,
    CORPORATE: Number(map.get("rate_CORPORATE") || DEFAULT_COMMISSION_RATES.CORPORATE) || 15,
    UPI: Number(map.get("rate_UPI") || DEFAULT_COMMISSION_RATES.UPI) || 12,
    USDT_TRC20: Number(map.get("rate_USDT_TRC20") || DEFAULT_COMMISSION_RATES.USDT_TRC20) || 14,
    USDT_BEP20: Number(map.get("rate_USDT_BEP20") || DEFAULT_COMMISSION_RATES.USDT_BEP20) || 14,
  };
}
