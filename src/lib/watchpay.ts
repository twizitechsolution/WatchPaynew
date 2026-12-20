import crypto from "crypto";
import QRCode from "qrcode";
import { prisma } from "@/lib/prisma";

export interface WatchPaySettings {
  enabled: boolean;
  baseUrl: string;
  apiKey: string;
  apiSecret: string;
  siteBaseUrl: string;
}

export async function getWatchPaySettings(): Promise<WatchPaySettings> {
  const keys = [
    "watchpay_enabled",
    "watchpay_base_url",
    "watchpay_api_key",
    "watchpay_api_secret",
    "site_base_url",
  ];
  const rows = await prisma.systemSetting.findMany({
    where: { key: { in: keys } },
  });
  const map = new Map(rows.map((r) => [r.key, r.value]));

  return {
    enabled: map.get("watchpay_enabled") === "1",
    baseUrl: (map.get("watchpay_base_url") || "https://watchpay.cc").trim().replace(/\/+$/, ""),
    apiKey: (map.get("watchpay_api_key") || "").trim(),
    apiSecret: (map.get("watchpay_api_secret") || "").trim(),
    siteBaseUrl: (map.get("site_base_url") || "").trim().replace(/\/+$/, ""),
  };
}

export function watchpaySign(
  params: Record<string, string | number | boolean | null | undefined>,
  apiSecret: string
): string {
  const filteredKeys = Object.keys(params)
    .filter((k) => {
      if (k === "sign") return false;
      const v = params[k];
      if (v === null || v === undefined) return false;
      const s = String(v);
      return s !== "" && s !== "none" && s !== "null";
    })
    .sort();

  const pairs = filteredKeys.map((k) => `${k}=${String(params[k])}`);
  const signSource = `${pairs.join("&")}&key=${apiSecret}`;
  return crypto.createHash("sha256").update(signSource, "utf8").digest("hex").toLowerCase();
}

export function watchpayVerify(
  params: Record<string, string | number | boolean | null | undefined>,
  apiSecret: string
): boolean {
  const incoming = String(params.sign || "").trim().toLowerCase();
  if (!incoming || !apiSecret) return false;
  const expected = watchpaySign(params, apiSecret);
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
    userName: string;
    notifyUrl: string;
    pageUrl: string;
    ext?: string;
  }
): Promise<WatchPayCreateResult> {
  const payload: Record<string, string | number> = {
    merchant_order_id: input.mchOrderNo,
    amount: Number(input.amount.toFixed(2)),
    user_name: (input.userName || "Customer").slice(0, 60),
    notify_url: input.notifyUrl,
    redirect_url: input.pageUrl,
    currency: "INR",
    ...(input.ext ? { ext: input.ext } : {}),
  };
  payload.sign = watchpaySign(payload, settings.apiSecret);

  const res = await fetch(`${settings.baseUrl}/api/v1/pay/create`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Api-Key": settings.apiKey,
      "X-Api-Secret": settings.apiSecret,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(10000),
  });

  const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  if (!res.ok || !data) {
    return {
      success: false,
      message:
        (data && typeof (data.detail || data.message || data.error) === "string"
          ? String(data.detail || data.message || data.error)
          : null) || "Invalid response from WatchPay gateway",
    };
  }

  const payUrl = typeof data.pay_url === "string" ? data.pay_url : "";
  if (payUrl.length > 0) {
    return {
      success: true,
      payInfo: payUrl,
      orderNo: data.gateway_order_no
        ? String(data.gateway_order_no)
        : data.order_id
          ? String(data.order_id)
          : undefined,
    };
  }

  return {
    success: false,
    message: String(data.message || data.detail || "WatchPay order creation failed"),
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
  if (!settings.enabled || !settings.baseUrl || !settings.apiKey || !settings.apiSecret) {
    return null;
  }

  const payload: Record<string, string> = {
    merchant_order_id: mchOrderNo,
  };
  payload.sign = watchpaySign(payload, settings.apiSecret);

  try {
    const res = await fetch(`${settings.baseUrl}/api/v1/pay/query`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Api-Key": settings.apiKey,
        "X-Api-Secret": settings.apiSecret,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(4000),
    });
    const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    if (!res.ok || !data) return null;
    if (
      data.sign &&
      !watchpayVerify(data as Record<string, string | number | boolean | null | undefined>, settings.apiSecret)
    ) {
      return null;
    }
    const status = String(data.status || "").toUpperCase();
    return {
      paid: status === "SUCCESS" || status === "PAID" || status === "COMPLETED",
      failed: status === "FAILED" || status === "EXPIRED" || status === "CANCELLED",
      utrRef: data.utr ? String(data.utr) : undefined,
      gatewayOrderNo: data.gateway_order_no
        ? String(data.gateway_order_no)
        : data.platform_order_id
          ? String(data.platform_order_id)
          : data.order_id
            ? String(data.order_id)
            : undefined,
    };
  } catch {
    return null;
  }
}

export interface WatchPayCashierDetails {
  upi: string;
  upiLink: string;
  qrDataUrl: string;
  paytmLink?: string;
  phonepeLink?: string;
  amount: number;
  remark?: string;
  countDown: number;
  cashierOrderNo: string;
}

export async function resolveCashierDetails(
  payUrl: string
): Promise<WatchPayCashierDetails | null> {
  try {
    let orderNo = "";
    const directMatch = payUrl.match(/orderNo=([A-Za-z0-9_-]+)/);
    if (directMatch) {
      orderNo = directMatch[1];
    } else {
      const pageRes = await fetch(payUrl, {
        signal: AbortSignal.timeout(5000),
      });
      const html = await pageRes.text();
      const iframeMatch = html.match(/fast\.to-wallet\.com[^"'<>]*orderNo=([A-Za-z0-9_-]+)/i);
      if (iframeMatch) {
        orderNo = iframeMatch[1];
      }
    }

    if (!orderNo) return null;

    const apiRes = await fetch("https://fast.to-wallet.com/prod-api/api/wallet/getOrder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderNo }),
      signal: AbortSignal.timeout(5000),
    });
    const json = (await apiRes.json().catch(() => null)) as {
      code?: number;
      data?: {
        upi?: string;
        payUrl?: string;
        payAmount?: number;
        amount?: number;
        remark?: string;
        countDown?: number;
        payUpiLinkList?: {
          paytm?: string;
          phonepe?: string;
          upi?: string;
        };
      };
    } | null;

    const d = json?.data;
    if (!d || !d.upi || !d.payUrl) return null;

    const qrDataUrl = await QRCode.toDataURL(d.payUrl, {
      width: 240,
      margin: 1,
      color: { dark: "#071940", light: "#FFFFFF" },
    });

    return {
      upi: d.upi,
      upiLink: d.payUpiLinkList?.upi || d.payUrl,
      qrDataUrl,
      paytmLink: d.payUpiLinkList?.paytm,
      phonepeLink: d.payUpiLinkList?.phonepe,
      amount: Number(d.payAmount ?? d.amount ?? 0),
      remark: d.remark || orderNo,
      countDown: Number(d.countDown ?? 240),
      cashierOrderNo: orderNo,
    };
  } catch {
    return null;
  }
}

export async function submitCashierUtr(
  cashierOrderNo: string,
  utr: string
): Promise<{ success: boolean; message: string }> {
  try {
    const res = await fetch("https://fast.to-wallet.com/prod-api/api/wallet/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderNo: cashierOrderNo.trim(),
        utr: utr.trim(),
      }),
      signal: AbortSignal.timeout(8000),
    });
    const data = (await res.json().catch(() => null)) as {
      code?: number;
      message?: string;
      msg?: string;
    } | null;

    if (res.ok && data?.code === 200) {
      return {
        success: true,
        message: data.message || "UTR submitted successfully",
      };
    }

    return {
      success: false,
      message: data?.message || data?.msg || `Cashier returned HTTP ${res.status}`,
    };
  } catch (err) {
    return {
      success: false,
      message: err instanceof Error ? err.message : "Network error submitting UTR",
    };
  }
}

export async function bindWatchPayUtr(
  settings: WatchPaySettings,
  mchOrderNo: string,
  utr: string
): Promise<{ success: boolean; message: string }> {
  if (!settings.enabled || !settings.baseUrl || !settings.apiKey || !settings.apiSecret) {
    return { success: false, message: "WatchPay gateway is not configured" };
  }

  const payload: Record<string, string> = {
    merchant_order_id: mchOrderNo,
    utr: utr.trim(),
  };
  payload.sign = watchpaySign(payload, settings.apiSecret);

  try {
    const res = await fetch(`${settings.baseUrl}/api/v1/pay/bind-utr`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Api-Key": settings.apiKey,
        "X-Api-Secret": settings.apiSecret,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000),
    });
    const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    if (!res.ok) {
      return {
        success: false,
        message:
          (data && (data.detail || data.message || data.error)
            ? String(data.detail || data.message || data.error)
            : null) || `Gateway returned HTTP ${res.status}`,
      };
    }
    return {
      success: true,
      message: String(data?.message || "UTR submitted to WatchPay"),
    };
  } catch (err) {
    return {
      success: false,
      message: err instanceof Error ? err.message : "Network error submitting UTR",
    };
  }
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
      user: { select: { id: true, referredById: true, isActivated: true, activeBonusCode: true, bonusDiscount: true } },
      linkedAccount: { select: { id: true, type: true, status: true, runningFeeAmount: true, isRunningFeePaid: true } },
    },
  });

  if (!deposit || deposit.status !== "pending") {
    return false;
  }

  let approved = false;
  const isRunningFee = deposit.purpose === "RUNNING_FEE";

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

    const accLabel = deposit.linkedAccount?.type || "Account";

    if (isRunningFee) {
      if (deposit.linkedAccountId) {
        await tx.linkedAccount.update({
          where: { id: deposit.linkedAccountId },
          data: { status: "INACTIVE", isRunningFeePaid: true },
        });
      }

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
            title: `Running Fees - ${accLabel}`,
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
          title: "Running Fees Paid",
          message: `Running fees (₹${deposit.amount.toFixed(2)}) for your ${accLabel} account have been paid. You can now start running your account.`,
          category: "SYSTEM",
        },
      });
      return;
    }

    // Security Deposit flow
    const needsRunningFee =
      deposit.linkedAccount && Number(deposit.linkedAccount.runningFeeAmount || 0) > 0;
    const nextStatus = needsRunningFee ? "RUNNING_FEE_PENDING" : "INACTIVE";

    if (deposit.linkedAccountId && deposit.linkedAccount?.status === "PENDING_ACTIVATION") {
      await tx.linkedAccount.update({
        where: { id: deposit.linkedAccountId },
        data: {
          status: nextStatus,
          isRunningFeePaid: !needsRunningFee,
        },
      });
    }

    const usedBonusCode = deposit.user.activeBonusCode;
    await tx.user.update({
      where: { id: deposit.userId },
      data: {
        isActivated: true,
        ...(usedBonusCode ? { activeBonusCode: null, bonusDiscount: 0 } : {}),
      },
    });

    if (usedBonusCode) {
      await tx.bonusCode.updateMany({
        where: { code: usedBonusCode },
        data: { usedCount: { increment: 1 } },
      });
    }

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
        title: needsRunningFee ? "Security Deposit Paid" : "Account Activated",
        message: needsRunningFee
          ? `Security deposit (₹${deposit.amount.toFixed(2)}) for your ${accLabel} account is confirmed. Please pay running fees (₹${Number(deposit.linkedAccount?.runningFeeAmount || 0).toFixed(2)}) to start running.`
          : `Your ${accLabel} account has been activated after WatchPay security deposit (₹${deposit.amount.toFixed(2)}).`,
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
