import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { syncAndGetTodayStats } from "@/lib/dailyReset";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const unreadNotifications = await prisma.notification.count({
    where: { userId: user.id, isRead: false },
  });
  const todayStats = await syncAndGetTodayStats(user.id, {
    todayCommission: user.todayCommission,
    todayVolume: user.todayVolume,
  });

  return NextResponse.json({
    success: true,
    user: {
      id: user.id,
      uid: user.uid,
      name: user.name,
      mobile: user.mobile,
      role: user.role,
      avatarUrl: user.avatarUrl,
      isPremium: user.isPremium,
      accountStatus: user.accountStatus,
      availableBalance: user.availableBalance,
      todayCommission: todayStats.todayCommission,
      todayVolume: todayStats.todayVolume,
      totalCommission: user.totalCommission,
      totalWithdraw: user.totalWithdraw,
      activeBonusCode: user.activeBonusCode,
      bonusDiscount: user.bonusDiscount,
      pushEnabled: user.pushEnabled,
      createdAt: user.createdAt,
    },
    unreadNotifications,
  });
}
