import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  const setting = await prisma.systemSetting.findUnique({
    where: { key: "USDT_INR_RATE" },
  });

  const usdtRate = setting ? Number(setting.value) || 100 : 100;
  return NextResponse.json({ success: true, usdtRate });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const rate = Number(body.usdtRate);
  if (!Number.isFinite(rate) || rate < 1 || rate > 10000) {
    return NextResponse.json(
      { success: false, message: "Please enter a valid USDT rate (₹1 - ₹10,000)" },
      { status: 400 }
    );
  }

  const updated = await prisma.systemSetting.upsert({
    where: { key: "USDT_INR_RATE" },
    update: { value: String(rate) },
    create: { key: "USDT_INR_RATE", value: String(rate) },
  });

  return NextResponse.json({
    success: true,
    usdtRate: Number(updated.value),
    message: "USDT rate updated successfully",
  });
}
