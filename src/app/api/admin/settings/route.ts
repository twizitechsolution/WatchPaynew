import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { COMMISSION_RATE_KEYS, getCommissionRates } from "@/lib/commissionRates";
import { ACCOUNT_TYPES, getAccountAmounts } from "@/lib/amountSettings";
import { SUPPORT_LINK_KEYS, getSupportLinks } from "@/lib/supportLinks";

const WATCHPAY_KEYS = [
  "USDT_INR_RATE",
  "watchpay_enabled",
  "watchpay_base_url",
  "watchpay_api_key",
  "watchpay_api_secret",
  "site_base_url",
] as const;

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  const rows = await prisma.systemSetting.findMany({
    where: { key: { in: [...WATCHPAY_KEYS] } },
  });
  const map = new Map(rows.map((r) => [r.key, r.value]));

  const [rates, amounts, supportLinks] = await Promise.all([
    getCommissionRates(),
    getAccountAmounts(),
    getSupportLinks(),
  ]);

  return NextResponse.json({
    success: true,
    usdtRate: Number(map.get("USDT_INR_RATE") || 100) || 100,
    rates,
    deposits: amounts.deposits,
    runningFees: amounts.runningFees,
    supportLinks,
    watchpay_enabled: map.get("watchpay_enabled") || "0",
    watchpay_base_url: map.get("watchpay_base_url") || "https://watchpay.cc",
    watchpay_api_key: map.get("watchpay_api_key") || "",
    watchpay_api_secret: map.get("watchpay_api_secret") || "",
    site_base_url: map.get("site_base_url") || "",
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;

  if (body.usdtRate !== undefined) {
    const rate = Number(body.usdtRate);
    if (!Number.isFinite(rate) || rate < 1 || rate > 10000) {
      return NextResponse.json(
        { success: false, message: "Please enter a valid USDT rate (₹1 - ₹10,000)" },
        { status: 400 }
      );
    }
    await prisma.systemSetting.upsert({
      where: { key: "USDT_INR_RATE" },
      update: { value: String(rate) },
      create: { key: "USDT_INR_RATE", value: String(rate) },
    });
  }

  const stringUpdates: { key: string; value: string }[] = [];
  if (body.watchpay_enabled !== undefined) {
    stringUpdates.push({
      key: "watchpay_enabled",
      value: body.watchpay_enabled === "1" || body.watchpay_enabled === true ? "1" : "0",
    });
  }
  if (body.watchpay_base_url !== undefined) {
    stringUpdates.push({
      key: "watchpay_base_url",
      value: String(body.watchpay_base_url).trim().replace(/\/+$/, ""),
    });
  }
  if (body.watchpay_api_key !== undefined) {
    stringUpdates.push({
      key: "watchpay_api_key",
      value: String(body.watchpay_api_key).trim(),
    });
  }
  if (body.watchpay_api_secret !== undefined) {
    stringUpdates.push({
      key: "watchpay_api_secret",
      value: String(body.watchpay_api_secret).trim(),
    });
  }
  if (body.site_base_url !== undefined) {
    stringUpdates.push({
      key: "site_base_url",
      value: String(body.site_base_url).trim().replace(/\/+$/, ""),
    });
  }

  if (body.rates && typeof body.rates === "object") {
    const incomingRates = body.rates as Record<string, unknown>;
    for (const key of COMMISSION_RATE_KEYS) {
      const typeKey = key.replace("rate_", "");
      const val = incomingRates[typeKey] ?? incomingRates[key];
      if (val !== undefined) {
        const num = Number(val);
        if (Number.isFinite(num) && num >= 0 && num <= 100) {
          stringUpdates.push({ key, value: String(num) });
        }
      }
    }
  }

  if (body.deposits && typeof body.deposits === "object") {
    const incomingDeposits = body.deposits as Record<string, unknown>;
    for (const accType of ACCOUNT_TYPES) {
      const key = `deposit_${accType}`;
      const val = incomingDeposits[accType] ?? incomingDeposits[key];
      if (val !== undefined) {
        const num = Number(val);
        if (Number.isFinite(num) && num >= 0 && num <= 1000000) {
          stringUpdates.push({ key, value: String(num) });
        }
      }
    }
  }

  if (body.runningFees && typeof body.runningFees === "object") {
    const incomingRunning = body.runningFees as Record<string, unknown>;
    for (const accType of ACCOUNT_TYPES) {
      const key = `running_${accType}`;
      const val = incomingRunning[accType] ?? incomingRunning[key];
      if (val !== undefined) {
        const num = Number(val);
        if (Number.isFinite(num) && num >= 0 && num <= 1000000) {
          stringUpdates.push({ key, value: String(num) });
        }
      }
    }
  }

  if (body.supportLinks && typeof body.supportLinks === "object") {
    const incomingLinks = body.supportLinks as Record<string, unknown>;
    for (const key of SUPPORT_LINK_KEYS) {
      const val = incomingLinks[key];
      if (val !== undefined) {
        stringUpdates.push({ key, value: String(val).trim() });
      }
    }
  }

  for (const item of stringUpdates) {
    await prisma.systemSetting.upsert({
      where: { key: item.key },
      update: { value: item.value },
      create: { key: item.key, value: item.value },
    });
  }

  return NextResponse.json({
    success: true,
    usdtRate: body.usdtRate !== undefined ? Number(body.usdtRate) : undefined,
    message: "Settings updated successfully",
  });
}
