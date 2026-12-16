import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { syncAndGetTodayStats } from "@/lib/dailyReset";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");
  const q = searchParams.get("q")?.trim();

  const where: Record<string, unknown> = { userId: user.id };
  if (type && type !== "ALL") {
    where.type = type;
  }
  if (q) {
    where.title = { contains: q };
  }

  const transactions = await prisma.transaction.findMany({
    where,
    orderBy: { createdAt: "desc" },
  });

  const primaryAccount = await prisma.linkedAccount.findFirst({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });

  const totalDebited = transactions
    .filter((t) => t.direction === "OUT" && t.type === "DEBIT")
    .reduce((sum, t) => sum + t.amount, 0);

  const todayStats = await syncAndGetTodayStats(user.id, {
    todayCommission: user.todayCommission,
    todayVolume: user.todayVolume,
  });

  return NextResponse.json({
    success: true,
    transactions,
    todayVolume: todayStats.todayVolume,
    totalDebited,
    primaryAccount: primaryAccount
      ? {
          type: primaryAccount.type,
          bankName: primaryAccount.bankName || "",
          accountNumber: primaryAccount.accountNumber || null,
          upiId: primaryAccount.upiId || null,
        }
      : null,
  });
}
