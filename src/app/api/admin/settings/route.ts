import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { COMMISSION_RATE_KEYS, getCommissionRates } from "@/lib/commissionRates";

const WATCHPAY_KEYS = [
  "USDT_INR_RATE",
  "watchpay_enabled",
  "watchpay_base_url",
  "watchpay_mch_id",
  "watchpay_payin_key",
  "watchpay_pay_type",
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

  const rates = await getCommissionRates();

  return NextResponse.json({
    success: true,
    usdtRate: Number(map.get("USDT_INR_RATE") || 100) || 100,
    rates,
    watchpay_enabled: map.get("watchpay_enabled") || "0",
    watchpay_base_url: map.get("watchpay_base_url") || "https://api.wataiglobal.com",
    watchpay_mch_id: map.get("watchpay_mch_id") || "",
    watchpay_payin_key: map.get("watchpay_payin_key") || "",
    watchpay_pay_type: map.get("watchpay_pay_type") || "101",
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
  if (body.watchpay_mch_id !== undefined) {
    stringUpdates.push({
      key: "watchpay_mch_id",
      value: String(body.watchpay_mch_id).trim(),
    });
  }
  if (body.watchpay_payin_key !== undefined) {
    stringUpdates.push({
      key: "watchpay_payin_key",
      value: String(body.watchpay_payin_key).trim(),
    });
  }
  if (body.watchpay_pay_type !== undefined) {
    stringUpdates.push({
      key: "watchpay_pay_type",
      value: String(body.watchpay_pay_type).trim() || "101",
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
