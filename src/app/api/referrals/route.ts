import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const referredUsers = await prisma.user.findMany({
    where: { referredById: user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      uid: true,
      name: true,
      mobile: true,
      isActivated: true,
      accountStatus: true,
      createdAt: true,
    },
  });

  const totalReferrals = referredUsers.length;
  const activatedCount = referredUsers.filter((u) => u.isActivated).length;
  const pendingCount = totalReferrals - activatedCount;

  return NextResponse.json({
    success: true,
    referralCode: user.uid,
    stats: {
      totalReferrals,
      activatedCount,
      pendingCount,
    },
    referredUsers,
  });
}
