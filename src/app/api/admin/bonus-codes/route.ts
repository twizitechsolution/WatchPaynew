import { NextResponse } from "next/server";
import crypto from "crypto";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function generateBonusCodeString(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "1XP";
  for (let i = 0; i < 6; i++) {
    code += chars[crypto.randomInt(0, chars.length)];
  }
  return code;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  const codes = await prisma.bonusCode.findMany({
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ success: true, codes });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    code?: string;
    discountAmount?: number;
    maxUses?: number;
    expiresAt?: string | null;
  };

  const discountAmount = Number(body.discountAmount);
  if (!Number.isFinite(discountAmount) || discountAmount <= 0 || discountAmount > 100000) {
    return NextResponse.json(
      { success: false, message: "Enter a valid discount amount (₹1 - ₹1,00,000)" },
      { status: 400 }
    );
  }

  const maxUses = body.maxUses !== undefined ? Math.floor(Number(body.maxUses)) : 1;
  if (!Number.isFinite(maxUses) || maxUses < 1 || maxUses > 100000) {
    return NextResponse.json(
      { success: false, message: "Enter valid max uses (1 - 1,00,000)" },
      { status: 400 }
    );
  }

  let code = (body.code || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
  if (!code) {
    code = generateBonusCodeString();
  }

  const existing = await prisma.bonusCode.findUnique({ where: { code } });
  if (existing) {
    return NextResponse.json(
      { success: false, message: `Bonus code ${code} already exists` },
      { status: 409 }
    );
  }

  let expiresAt: Date | null = null;
  if (body.expiresAt) {
    const parsed = new Date(body.expiresAt);
    if (!Number.isNaN(parsed.getTime())) {
      expiresAt = parsed;
    }
  }

  const created = await prisma.bonusCode.create({
    data: {
      code,
      discountAmount,
      maxUses,
      expiresAt,
      isActive: true,
    },
  });

  return NextResponse.json({
    success: true,
    bonusCode: created,
    message: `Bonus code ${created.code} created`,
  });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    id?: number;
    isActive?: boolean;
    discountAmount?: number;
    maxUses?: number;
  };

  const id = Number(body.id);
  if (!id) {
    return NextResponse.json({ success: false, message: "Invalid bonus code ID" }, { status: 400 });
  }

  const data: { isActive?: boolean; discountAmount?: number; maxUses?: number } = {};
  if (typeof body.isActive === "boolean") data.isActive = body.isActive;
  if (body.discountAmount !== undefined && Number.isFinite(Number(body.discountAmount)) && Number(body.discountAmount) > 0) {
    data.discountAmount = Number(body.discountAmount);
  }
  if (body.maxUses !== undefined && Number.isFinite(Number(body.maxUses)) && Number(body.maxUses) >= 1) {
    data.maxUses = Math.floor(Number(body.maxUses));
  }

  const updated = await prisma.bonusCode.update({
    where: { id },
    data,
  });

  return NextResponse.json({ success: true, bonusCode: updated });
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!id) {
    return NextResponse.json({ success: false, message: "Invalid bonus code ID" }, { status: 400 });
  }

  await prisma.bonusCode.delete({ where: { id } }).catch(() => null);
  return NextResponse.json({ success: true, message: "Bonus code deleted" });
}
