import { prisma } from "@/lib/prisma";

export const SUPPORT_LINK_KEYS = [
  "telegram_support_url",
  "online_support_url",
  "official_channel_url",
  "work_panel_channel_url",
  "work_proof_channel_url",
] as const;

export type SupportLinkKey = (typeof SUPPORT_LINK_KEYS)[number];

export const DEFAULT_SUPPORT_LINKS: Record<SupportLinkKey, string> = {
  telegram_support_url: "https://t.me/1XPaypannel",
  online_support_url: "/user/online-support",
  official_channel_url: "https://t.me/+9pQXe_qqZL84YWU9",
  work_panel_channel_url: "https://t.me/1XPaypannel",
  work_proof_channel_url: "https://t.me/+3J8Lp3VOzVA4ZGE1",
};

export async function getSupportLinks(): Promise<Record<SupportLinkKey, string>> {
  const rows = await prisma.systemSetting.findMany({
    where: { key: { in: [...SUPPORT_LINK_KEYS] } },
  });
  const map = new Map(rows.map((r) => [r.key, r.value]));

  const out = { ...DEFAULT_SUPPORT_LINKS };
  for (const key of SUPPORT_LINK_KEYS) {
    const val = map.get(key)?.trim();
    if (val) out[key] = val;
  }
  return out;
}
