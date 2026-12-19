import { NextResponse } from "next/server";
import { createSession, getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  approveDepositAtomically,
  getWatchPaySettings,
  queryWatchPayOrder,
} from "@/lib/watchpay";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const order = (searchParams.get("order") || "").trim();

  if (!order) {
    return NextResponse.json({ success: false, message: "Missing order reference" }, { status: 400 });
  }

  let deposit = await prisma.deposit.findUnique({
    where: { mchOrderNo: order },
    include: { user: { select: { id: true } } },
  });

  if (!deposit) {
    return NextResponse.json({ success: false, message: "Order not found" }, { status: 404 });
  }

  if (deposit.status === "pending") {
    const settings = await getWatchPaySettings();
    const q = await queryWatchPayOrder(settings, deposit.mchOrderNo);
    if (q?.paid) {
      await approveDepositAtomically({
        depositId: deposit.id,
        utrRef: q.utrRef,
        gatewayOrderNo: q.gatewayOrderNo,
        adminNote: "Auto-approved via WatchPay return query",
      });
      deposit = (await prisma.deposit.findUnique({
        where: { id: deposit.id },
        include: { user: { select: { id: true } } },
      }))!;
    } else if (q?.failed) {
      await prisma.$transaction([
        prisma.deposit.updateMany({
          where: { id: deposit.id, status: "pending" },
          data: {
            status: "failed",
            adminNote: "Payment failed at WatchPay gateway",
            processedAt: new Date(),
          },
        }),
        prisma.transaction.updateMany({
          where: {
            userId: deposit.userId,
            referenceId: deposit.mchOrderNo,
            type: "DEPOSIT",
          },
          data: { status: "FAILED" },
        }),
      ]);
      deposit = (await prisma.deposit.findUnique({
        where: { id: deposit.id },
        include: { user: { select: { id: true } } },
      }))!;
    }
  }

  // Safely restore session if missing on cross-origin return within 30 minutes
  const currentUser = await getCurrentUser();
  const ageMs = Date.now() - deposit.createdAt.getTime();
  if (!currentUser && ageMs <= 30 * 60 * 1000) {
    await createSession(deposit.userId);
  }

  return NextResponse.json({
    success: true,
    status: deposit.status,
    amount: deposit.amount,
    mchOrderNo: deposit.mchOrderNo,
    utrRef: deposit.utrRef,
  });
}
