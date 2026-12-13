import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: NextRequest) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const id = Number(body.id);
  if (!id) {
    return NextResponse.json({ success: false, message: "Invalid user ID" }, { status: 400 });
  }

  const data: Record<string, unknown> = {};
  if (typeof body.name === "string" && body.name.trim().length >= 2) {
    data.name = body.name.trim();
  }
  if (typeof body.mobile === "string" && /^\d{10}$/.test(body.mobile.trim())) {
    data.mobile = body.mobile.trim();
  }
  if (body.accountStatus === "ACTIVE" || body.accountStatus === "STOPPED") {
    data.accountStatus = body.accountStatus;
  }
  if (typeof body.isPremium === "boolean") data.isPremium = body.isPremium;
  if (typeof body.isActivated === "boolean") data.isActivated = body.isActivated;
  if (typeof body.availableBalance === "number" && Number.isFinite(body.availableBalance)) {
    data.availableBalance = Math.max(0, body.availableBalance);
  }
  if (typeof body.todayCommission === "number" && Number.isFinite(body.todayCommission)) {
    data.todayCommission = Math.max(0, body.todayCommission);
  }
  if (typeof body.totalCommission === "number" && Number.isFinite(body.totalCommission)) {
    data.totalCommission = Math.max(0, body.totalCommission);
  }
  if (typeof body.todayVolume === "number" && Number.isFinite(body.todayVolume)) {
    data.todayVolume = Math.max(0, body.todayVolume);
  }
  if (typeof body.bonusDiscount === "number" && Number.isFinite(body.bonusDiscount)) {
    data.bonusDiscount = Math.max(0, body.bonusDiscount);
  }
  if (typeof body.newPassword === "string" && body.newPassword.trim().length >= 6) {
    data.passwordHash = await bcrypt.hash(body.newPassword.trim(), 10);
  }

  const updated = await prisma.user.update({
    where: { id },
    data,
    select: {
      id: true,
      uid: true,
      name: true,
      mobile: true,
      accountStatus: true,
      isPremium: true,
      isActivated: true,
      availableBalance: true,
      todayCommission: true,
      totalCommission: true,
      todayVolume: true,
      bonusDiscount: true,
    },
  });

  return NextResponse.json({ success: true, user: updated });
}
