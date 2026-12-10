import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  const [users, accounts, withdrawals, tickets, popups] = await Promise.all([
    prisma.user.findMany({
      where: { role: "USER" },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        uid: true,
        name: true,
        mobile: true,
        isPremium: true,
        accountStatus: true,
        isActivated: true,
        availableBalance: true,
        todayVolume: true,
        totalCommission: true,
        totalWithdraw: true,
        createdAt: true,
      },
    }),
    prisma.linkedAccount.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { uid: true, name: true, mobile: true } },
      },
    }),
    prisma.withdrawal.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
      include: {
        user: { select: { uid: true, name: true } },
      },
    }),
    prisma.supportTicket.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { uid: true, name: true, mobile: true } },
      },
    }),
    prisma.loginPopup.findMany({
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    }),
  ]);

  const stats = {
    totalUsers: users.length,
    activeUsers: users.filter((u) => u.accountStatus === "ACTIVE").length,
    pendingAccounts: accounts.filter((a) => a.status === "PENDING_ACTIVATION").length,
    totalBalancePool: users.reduce((s, u) => s + u.availableBalance, 0),
    totalWithdrawals: withdrawals.reduce((s, w) => s + w.amount, 0),
    openTickets: tickets.filter((t) => t.status === "OPEN" || t.status === "IN_PROGRESS").length,
  };

  return NextResponse.json({
    success: true,
    stats,
    users,
    accounts,
    withdrawals,
    tickets,
    popups,
  });
}
