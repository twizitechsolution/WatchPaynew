import { prisma } from "@/lib/prisma";

export const ACCOUNT_TYPES = [
  "SAVING",
  "CURRENT",
  "CORPORATE",
  "UPI",
  "USDT_TRC20",
  "USDT_BEP20",
] as const;

export type AccountTypeKey = (typeof ACCOUNT_TYPES)[number];

export const DEFAULT_DEPOSIT_AMOUNTS: Record<AccountTypeKey, number> = {
  SAVING: 2000,
  CURRENT: 2000,
  CORPORATE: 5000,
  UPI: 2000,
  USDT_TRC20: 15000,
  USDT_BEP20: 15000,
};

export const DEFAULT_RUNNING_FEES: Record<AccountTypeKey, number> = {
  SAVING: 500,
  CURRENT: 800,
  CORPORATE: 1500,
  UPI: 500,
  USDT_TRC20: 1000,
  USDT_BEP20: 1000,
};

export const DEPOSIT_SETTING_KEYS = ACCOUNT_TYPES.map((t) => `deposit_${t}`);
export const RUNNING_SETTING_KEYS = ACCOUNT_TYPES.map((t) => `running_${t}`);

export interface AccountAmountsConfig {
  deposits: Record<AccountTypeKey, number>;
  runningFees: Record<AccountTypeKey, number>;
}

export async function getAccountAmounts(): Promise<AccountAmountsConfig> {
  const rows = await prisma.systemSetting.findMany({
    where: { key: { in: [...DEPOSIT_SETTING_KEYS, ...RUNNING_SETTING_KEYS] } },
  });
  const map = new Map(rows.map((r) => [r.key, r.value]));

  const deposits = { ...DEFAULT_DEPOSIT_AMOUNTS };
  const runningFees = { ...DEFAULT_RUNNING_FEES };

  for (const t of ACCOUNT_TYPES) {
    const dRaw = map.get(`deposit_${t}`);
    if (dRaw !== undefined) {
      const n = Number(dRaw);
      if (Number.isFinite(n) && n >= 0) deposits[t] = n;
    }
    const rRaw = map.get(`running_${t}`);
    if (rRaw !== undefined) {
      const n = Number(rRaw);
      if (Number.isFinite(n) && n >= 0) runningFees[t] = n;
    }
  }

  return { deposits, runningFees };
}
