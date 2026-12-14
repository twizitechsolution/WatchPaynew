import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { generateUid, getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const name = String(body.name || "").trim();
  const mobile = String(body.mobile || "").trim();
  const password = String(body.password || "").trim();
  const customUid = String(body.uid || "").trim().toUpperCase();
  const availableBalance = Math.max(0, Number(body.availableBalance) || 0);
  const isActivated = Boolean(body.isActivated);
  const accountStatus = body.accountStatus === "ACTIVE" ? "ACTIVE" : "STOPPED";

  if (name.length < 2) {
    return NextResponse.json({ success: false, message: "Full name is required" }, { status: 400 });
  }
  if (!/^\d{10}$/.test(mobile)) {
    return NextResponse.json({ success: false, message: "Mobile must be 10 digits" }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json({ success: false, message: "Password must be at least 6 characters" }, { status: 400 });
  }

  const existingMobile = await prisma.user.findUnique({ where: { mobile } });
  if (existingMobile) {
    return NextResponse.json({ success: false, message: "Mobile number already exists" }, { status: 409 });
  }

  let uid = customUid || generateUid();
  if (customUid) {
    const existingUid = await prisma.user.findUnique({ where: { uid: customUid } });
    if (existingUid) {
      return NextResponse.json({ success: false, message: "User ID already exists" }, { status: 409 });
    }
  } else {
    while (await prisma.user.findUnique({ where: { uid } })) {
      uid = generateUid();
    }
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const created = await prisma.user.create({
    data: {
      uid,
      name,
      mobile,
      passwordHash,
      plainPassword: password,
      role: "USER",
      isPremium: true,
      accountStatus,
      isActivated,
      availableBalance,
    },
    select: {
      id: true,
      uid: true,
      name: true,
      mobile: true,
      accountStatus: true,
      isActivated: true,
      availableBalance: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ success: true, user: created }, { status: 201 });
}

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
    data.plainPassword = body.newPassword.trim();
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
