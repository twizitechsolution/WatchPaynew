import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  updateProfileSchema,
  changePasswordSchema,
  bonusCodeSchema,
} from "@/lib/validators";

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: parsed.error.issues[0]?.message || "Invalid name" },
      { status: 400 }
    );
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { name: parsed.data.name },
  });

  return NextResponse.json({
    success: true,
    name: updated.name,
    message: "Profile updated successfully",
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const action = body.action;

  if (action === "change_password") {
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const valid = await bcrypt.compare(parsed.data.currentPassword, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { success: false, message: "Current password is incorrect" },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    return NextResponse.json({ success: true, message: "Password updated successfully" });
  }

  if (action === "apply_bonus") {
    const parsed = bonusCodeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.issues[0]?.message || "Invalid bonus code" },
        { status: 400 }
      );
    }

    const code = parsed.data.code.toUpperCase();
    const validCodes: Record<string, number> = {
      WELCOME50: 500,
      WATCHPAY25: 250,
      VIP100: 1000,
    };

    const discount = validCodes[code];
    if (!discount) {
      return NextResponse.json(
        { success: false, message: "Invalid or expired bonus code (Try: WELCOME50)" },
        { status: 400 }
      );
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { activeBonusCode: code, bonusDiscount: discount },
    });

    return NextResponse.json({
      success: true,
      code,
      discount,
      message: `Bonus code ${code} applied! ₹${discount} discount on account activation.`,
    });
  }

  return NextResponse.json({ success: false, message: "Invalid action" }, { status: 400 });
}
