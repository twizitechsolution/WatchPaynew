import { NextRequest, NextResponse } from "next/server";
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
  if (body.accountStatus === "ACTIVE" || body.accountStatus === "STOPPED") {
    data.accountStatus = body.accountStatus;
  }
  if (typeof body.isPremium === "boolean") data.isPremium = body.isPremium;
  if (typeof body.isActivated === "boolean") data.isActivated = body.isActivated;
  if (typeof body.availableBalance === "number" && Number.isFinite(body.availableBalance)) {
    data.availableBalance = Math.max(0, body.availableBalance);
  }

  const updated = await prisma.user.update({
    where: { id },
    data,
    select: {
      id: true,
      accountStatus: true,
      isPremium: true,
      isActivated: true,
      availableBalance: true,
    },
  });

  return NextResponse.json({ success: true, user: updated });
}
