import crypto from "crypto";
import { prisma } from "@/lib/prisma";

export interface WatchPaySettings {
  enabled: boolean;
  baseUrl: string;
  mchId: string;
  payinKey: string;
  payType: string;
  siteBaseUrl: string;
}

export async function getWatchPaySettings(): Promise<WatchPaySettings> {
  const keys = [
    "watchpay_enabled",
    "watchpay_base_url",
    "watchpay_mch_id",
    "watchpay_payin_key",
    "watchpay_pay_type",
    "site_base_url",
  ];
  const rows = await prisma.systemSetting.findMany({
    where: { key: { in: keys } },
  });
  const map = new Map(rows.map((r) => [r.key, r.value]));

  return {
    enabled: map.get("watchpay_enabled") === "1",
    baseUrl: (map.get("watchpay_base_url") || "https://api.wataiglobal.com").trim().replace(/\/+$/, ""),
    mchId: (map.get("watchpay_mch_id") || "").trim(),
    payinKey: (map.get("watchpay_payin_key") || "").trim(),
    payType: (map.get("watchpay_pay_type") || "101").trim() || "101",
    siteBaseUrl: (map.get("site_base_url") || "").trim().replace(/\/+$/, ""),
  };
}

export function watchpaySign(
  params: Record<string, string | number | boolean | null | undefined>,
  merchantKey: string
): string {
  const excluded = new Set(["sign", "sign_type", "signType"]);
  const filteredKeys = Object.keys(params)
    .filter((k) => {
      if (excluded.has(k)) return false;
      const v = params[k];
      return v !== null && v !== undefined && String(v) !== "";
    })
    .sort();

  const pairs = filteredKeys.map((k) => `${k}=${String(params[k])}`);
  const signSource = `${pairs.join("&")}&key=${merchantKey}`;
  return crypto.createHash("md5").update(signSource, "utf8").digest("hex").toLowerCase();
}

export function watchpayVerify(
  params: Record<string, string | number | boolean | null | undefined>,
  merchantKey: string
): boolean {
  const incoming = String(params.sign || "").trim().toLowerCase();
  if (!incoming || !merchantKey) return false;
  const expected = watchpaySign(params, merchantKey);
  if (incoming.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(incoming), Buffer.from(expected));
}

export function formatKolkataDate(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const get = (type: string) => parts.find((p) => p.type === type)?.value || "00";
  return `${get("year")}-${get("month")}-${get("day")} ${get("hour")}:${get("minute")}:${get("second")}`;
}

export function formatTradeAmount(amount: number): string {
  const fixed = Number(amount.toFixed(2));
  return Number.isInteger(fixed) ? String(fixed) : String(fixed);
}

export function resolveOrigin(request: Request, siteBaseUrl?: string): string {
  if (siteBaseUrl && siteBaseUrl.trim()) {
    return siteBaseUrl.trim().replace(/\/+$/, "");
  }
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "localhost:3001";
  const protoHeader = request.headers.get("x-forwarded-proto");
  const isLocal = host.startsWith("localhost") || host.startsWith("127.0.0.1");
  const proto = protoHeader ? protoHeader.split(",")[0].trim() : isLocal ? "http" : "https";
  return `${proto}://${host}`;
}

export interface WatchPayCreateResult {
  success: boolean;
  payInfo?: string;
  orderNo?: string;
  message?: string;
}

export async function createWatchPayOrder(
  settings: WatchPaySettings,
  input: {
    mchOrderNo: string;
    amount: number;
    notifyUrl: string;
    pageUrl: string;
    goodsName?: string;
  }
): Promise<WatchPayCreateResult> {
  const payload: Record<string, string> = {
    version: "1.0",
    mch_id: settings.mchId,
    notify_url: input.notifyUrl,
    page_url: input.pageUrl,
    mch_order_no: input.mchOrderNo,
    pay_type: settings.payType || "101",
    trade_amount: formatTradeAmount(input.amount),
    order_date: formatKolkataDate(),
    goods_name: (input.goodsName || "Wallet Recharge").slice(0, 50),
    sign_type: "MD5",
  };
  payload.sign = watchpaySign(payload, settings.payinKey);

  const formBody = new URLSearchParams(payload).toString();
  const res = await fetch(`${settings.baseUrl}/pay/web`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: formBody,
    signal: AbortSignal.timeout(10000),
  });

  const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  if (!res.ok || !data) {
    return { success: false, message: "Invalid response from WatchPay gateway" };
  }

  if (data.sign && !watchpayVerify(data as Record<string, string>, settings.payinKey)) {
    return { success: false, message: "Gateway signature verification failed" };
  }

  if (
    String(data.respCode || "") === "SUCCESS" &&
    String(data.tradeResult || "") === "1" &&
    typeof data.payInfo === "string" &&
    data.payInfo.length > 0
  ) {
    return {
      success: true,
      payInfo: data.payInfo,
      orderNo: data.orderNo ? String(data.orderNo) : undefined,
    };
  }

  return {
    success: false,
    message: String(data.tradeMsg || data.respMsg || "WatchPay order creation failed"),
  };
}

export interface WatchPayQueryResult {
  paid: boolean;
  failed: boolean;
  utrRef?: string;
  gatewayOrderNo?: string;
}

export async function queryWatchPayOrder(
  settings: WatchPaySettings,
  mchOrderNo: string
): Promise<WatchPayQueryResult | null> {
  if (!settings.enabled || !settings.baseUrl || !settings.mchId || !settings.payinKey) {
    return null;
  }

  const payload: Record<string, string> = {
    mch_id: settings.mchId,
    mch_order_no: mchOrderNo,
    sign_type: "MD5",
  };
  payload.sign = watchpaySign(payload, settings.payinKey);
  const body = new URLSearchParams(payload).toString();

  const endpoints = [`${settings.baseUrl}/pay/query`, `${settings.baseUrl}/query/pay`];
  for (const url of endpoints) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
        signal: AbortSignal.timeout(2500),
      });
      if (res.status === 404) continue;
      const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
      if (!res.ok || !data) return null;
      if (data.sign && !watchpayVerify(data as Record<string, string>, settings.payinKey)) {
        return null;
      }
      const tradeResult = String(data.tradeResult || "");
      return {
        paid: tradeResult === "1",
        failed: tradeResult === "2" || tradeResult === "3",
        utrRef: data.utr ? String(data.utr) : data.merTransferId ? String(data.merTransferId) : undefined,
        gatewayOrderNo: data.orderNo ? String(data.orderNo) : undefined,
      };
    } catch {
      return null;
    }
  }
  return null;
}

export async function approveDepositAtomically(params: {
  depositId: number;
  utrRef?: string | null;
  gatewayOrderNo?: string | null;
  adminNote?: string;
}): Promise<boolean> {
  const deposit = await prisma.deposit.findUnique({
    where: { id: params.depositId },
    include: {
      user: { select: { id: true, referredById: true, isActivated: true } },
      linkedAccount: { select: { id: true, type: true, status: true } },
    },
  });

  if (!deposit || deposit.status !== "pending") {
    return false;
  }

  let approved = false;

  await prisma.$transaction(async (tx) => {
    const updated = await tx.deposit.updateMany({
      where: { id: deposit.id, status: "pending" },
      data: {
        status: "approved",
        utrRef: params.utrRef ?? deposit.utrRef ?? null,
        gatewayOrderNo: params.gatewayOrderNo ?? deposit.gatewayOrderNo ?? null,
        adminNote: params.adminNote || "Auto-approved via WatchPay",
        processedAt: new Date(),
      },
    });

    if (updated.count !== 1) {
      return;
    }
    approved = true;

    if (deposit.linkedAccountId && deposit.linkedAccount?.status === "PENDING_ACTIVATION") {
      await tx.linkedAccount.update({
        where: { id: deposit.linkedAccountId },
        data: { status: "INACTIVE" },
      });
    }

    await tx.user.update({
      where: { id: deposit.userId },
      data: { isActivated: true },
    });

    const accLabel = deposit.linkedAccount?.type || "Account";
    const existingTx = await tx.transaction.updateMany({
      where: {
        userId: deposit.userId,
        referenceId: deposit.mchOrderNo,
        type: "DEPOSIT",
      },
      data: { status: "COMPLETED" },
    });
    if (existingTx.count === 0) {
      await tx.transaction.create({
        data: {
          userId: deposit.userId,
          linkedAccountId: deposit.linkedAccountId,
          type: "DEPOSIT",
          title: `Security Deposit - ${accLabel}`,
          amount: deposit.amount,
          direction: "OUT",
          status: "COMPLETED",
          referenceId: deposit.mchOrderNo,
        },
      });
    }

    await tx.notification.create({
      data: {
        userId: deposit.userId,
        title: "Account Activated",
        message: `Your ${accLabel} account has been activated after WatchPay security deposit (₹${deposit.amount.toFixed(2)}).`,
        category: "SYSTEM",
      },
    });

    if (deposit.user.referredById && !deposit.user.isActivated) {
      const refBonus = Number((deposit.amount * 0.2).toFixed(2));
      if (refBonus > 0) {
        await tx.user.update({
          where: { id: deposit.user.referredById },
          data: {
            availableBalance: { increment: refBonus },
            totalCommission: { increment: refBonus },
          },
        });
        await tx.transaction.create({
          data: {
            userId: deposit.user.referredById,
            type: "COMMISSION",
            title: "Referral Activation Bonus (20%)",
            amount: refBonus,
            direction: "IN",
            status: "COMPLETED",
            referenceId: `WP-REF-${deposit.mchOrderNo}`,
          },
        });
      }
    }
  });

  return approved;
}

export async function expireStalePendingDeposits(): Promise<{
  checked: number;
  approved: number;
  expired: number;
}> {
  const cutoff = new Date(Date.now() - 60 * 60 * 1000);
  const stale = await prisma.deposit.findMany({
    where: { status: "pending", createdAt: { lt: cutoff } },
    orderBy: { createdAt: "asc" },
    take: 10,
  });

  if (stale.length === 0) {
    return { checked: 0, approved: 0, expired: 0 };
  }

  const settings = await getWatchPaySettings();
  let approved = 0;
  let expired = 0;

  for (const dep of stale) {
    const q = await queryWatchPayOrder(settings, dep.mchOrderNo);
    if (q?.paid) {
      const ok = await approveDepositAtomically({
        depositId: dep.id,
        utrRef: q.utrRef,
        gatewayOrderNo: q.gatewayOrderNo,
        adminNote: "Auto-approved via WatchPay expiry check",
      });
      if (ok) approved++;
    } else {
      const res = await prisma.deposit.updateMany({
        where: { id: dep.id, status: "pending" },
        data: {
          status: "failed",
          adminNote: "Expired after 1 hour (unpaid)",
          processedAt: new Date(),
        },
      });
      if (res.count === 1) {
        await prisma.transaction.updateMany({
          where: { userId: dep.userId, referenceId: dep.mchOrderNo, type: "DEPOSIT" },
          data: { status: "FAILED" },
        });
        expired++;
      }
    }
  }

  return { checked: stale.length, approved, expired };
}
