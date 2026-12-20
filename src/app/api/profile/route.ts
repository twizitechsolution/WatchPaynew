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
  const dataToUpdate: { name?: string; avatarUrl?: string | null } = {};

  if (typeof body.name === "string") {
    const parsed = updateProfileSchema.safeParse({ name: body.name });
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.issues[0]?.message || "Invalid name" },
        { status: 400 }
      );
    }
    dataToUpdate.name = parsed.data.name;
  }

  if (body.avatarUrl !== undefined) {
    if (body.avatarUrl === null || body.avatarUrl === "") {
      dataToUpdate.avatarUrl = null;
    } else if (
      typeof body.avatarUrl === "string" &&
      body.avatarUrl.startsWith("data:image/") &&
      body.avatarUrl.length <= 500_000
    ) {
      dataToUpdate.avatarUrl = body.avatarUrl;
    } else {
      return NextResponse.json(
        { success: false, message: "Invalid profile image format or size (max 500KB)" },
        { status: 400 }
      );
    }
  }

  if (Object.keys(dataToUpdate).length === 0) {
    return NextResponse.json({ success: false, message: "No changes provided" }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: dataToUpdate,
  });

  return NextResponse.json({
    success: true,
    name: updated.name,
    avatarUrl: updated.avatarUrl,
    message: dataToUpdate.avatarUrl !== undefined && !dataToUpdate.name
      ? "Profile picture updated"
      : "Profile updated successfully",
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

    const code = parsed.data.code.trim().toUpperCase();
    const bonus = await prisma.bonusCode.findUnique({ where: { code } });

    if (!bonus || !bonus.isActive) {
      return NextResponse.json(
        { success: false, message: "Invalid or inactive bonus code" },
        { status: 400 }
      );
    }

    if (bonus.expiresAt && bonus.expiresAt.getTime() < Date.now()) {
      return NextResponse.json(
        { success: false, message: "This bonus code has expired" },
        { status: 400 }
      );
    }

    if (bonus.usedCount >= bonus.maxUses) {
      return NextResponse.json(
        { success: false, message: "This bonus code has reached its usage limit" },
        { status: 400 }
      );
    }

    const discount = Number(bonus.discountAmount);
    await prisma.user.update({
      where: { id: user.id },
      data: { activeBonusCode: bonus.code, bonusDiscount: discount },
    });

    return NextResponse.json({
      success: true,
      code: bonus.code,
      discount,
      message: `Bonus code ${bonus.code} applied! ₹${discount} discount on account activation.`,
    });
  }

  return NextResponse.json({ success: false, message: "Invalid action" }, { status: 400 });
}
