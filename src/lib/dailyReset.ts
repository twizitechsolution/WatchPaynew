import { prisma } from "@/lib/prisma";

/**
 * Returns the Date corresponding to 00:00:00 Asia/Kolkata (IST) for the current day.
 */
export function getTodayStartIST(now = new Date()): Date {
  const istDate = now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  return new Date(`${istDate}T00:00:00+05:30`);
}

/**
 * Computes Today's Commission and Today's Volume strictly from transactions
 * created since 12:00 AM IST today, and syncs the User record if stale.
 */
export async function syncAndGetTodayStats(
  userId: number,
  currentStored?: { todayCommission: number; todayVolume: number }
): Promise<{ todayCommission: number; todayVolume: number }> {
  const todayStart = getTodayStartIST();

  const todaysCredits = await prisma.transaction.findMany({
    where: {
      userId,
      type: "CREDIT",
      direction: "IN",
      createdAt: { gte: todayStart },
    },
    select: { amount: true, orderAmount: true },
  });

  const todayCommission = Number(
    todaysCredits.reduce((sum, t) => sum + t.amount, 0).toFixed(2)
  );
  const todayVolume = Number(
    todaysCredits.reduce((sum, t) => sum + (t.orderAmount ?? t.amount), 0).toFixed(2)
  );

  if (
    !currentStored ||
    currentStored.todayCommission !== todayCommission ||
    currentStored.todayVolume !== todayVolume
  ) {
    await prisma.user.update({
      where: { id: userId },
      data: { todayCommission, todayVolume },
    });
  }

  return { todayCommission, todayVolume };
}
