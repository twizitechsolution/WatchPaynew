import crypto from "crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  createWatchPayOrder,
  expireStalePendingDeposits,
  getWatchPaySettings,
  resolveCashierDetails,
  resolveOrigin,
} from "@/lib/watchpay";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const accountId = Number(id);
  const account = await prisma.linkedAccount.findFirst({
    where: { id: accountId, userId: user.id },
  });

  if (!account) {
    return NextResponse.json({ success: false, message: "Account not found" }, { status: 404 });
  }

  if (account.status !== "PENDING_ACTIVATION") {
    return NextResponse.json({ success: false, message: "Account is already activated" }, { status: 400 });
  }

  // Non-blocking expiry cleanup for stale >60m pending orders
  void expireStalePendingDeposits().catch(() => {});

  // Anti-spam limits (last 60 minutes)
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const [pendingLastHour, unpaidLastHour] = await Promise.all([
    prisma.deposit.count({
      where: { userId: user.id, status: "pending", createdAt: { gte: oneHourAgo } },
    }),
    prisma.deposit.count({
      where: { userId: user.id, status: { not: "approved" }, createdAt: { gte: oneHourAgo } },
    }),
  ]);

  if (pendingLastHour >= 5) {
    return NextResponse.json(
      { success: false, message: "Too many pending orders. Please wait before creating another." },
      { status: 429 }
    );
  }
  if (unpaidLastHour >= 8) {
    return NextResponse.json(
      { success: false, message: "Too many unpaid payment attempts this hour. Please try again later." },
      { status: 429 }
    );
  }

  const payable = Math.max(0, account.securityDepositAmount - user.bonusDiscount);
  const settings = await getWatchPaySettings();

  if (settings.enabled) {
    if (!settings.baseUrl || !settings.apiKey || !settings.apiSecret) {
      return NextResponse.json(
        { success: false, message: "WatchPay gateway credentials are not configured in Admin Panel." },
        { status: 500 }
      );
    }

    const mchOrderNo = `ORD${user.id}_${crypto.randomBytes(4).toString("hex")}`;
    const deposit = await prisma.deposit.create({
      data: {
        userId: user.id,
        linkedAccountId: account.id,
        amount: payable,
        gateway: "WATCHPAY",
        mchOrderNo,
        status: "pending",
      },
    });

    await prisma.transaction.create({
      data: {
        userId: user.id,
        linkedAccountId: account.id,
        type: "DEPOSIT",
        title: `Security Deposit - ${account.type}`,
        amount: payable,
        direction: "OUT",
        status: "PENDING",
        referenceId: mchOrderNo,
      },
    });

    const origin = resolveOrigin(request, settings.siteBaseUrl);
    const gw = await createWatchPayOrder(settings, {
      mchOrderNo,
      amount: payable,
      userName: user.name || user.uid,
      notifyUrl: `${origin}/api/watchpay/notify`,
      pageUrl: `${origin}/pay-return?order=${encodeURIComponent(mchOrderNo)}`,
      ext: `acc_${account.id}`,
    });

    if (!gw.success || !gw.payInfo) {
      await prisma.$transaction([
        prisma.deposit.update({
          where: { id: deposit.id },
          data: {
            status: "failed",
            adminNote: gw.message || "Gateway rejected order",
            processedAt: new Date(),
          },
        }),
        prisma.transaction.updateMany({
          where: { userId: user.id, referenceId: mchOrderNo, type: "DEPOSIT" },
          data: { status: "FAILED" },
        }),
      ]);
      return NextResponse.json(
        { success: false, message: gw.message || "Unable to start WatchPay payment" },
        { status: 400 }
      );
    }

    if (gw.orderNo) {
      await prisma.deposit.update({
        where: { id: deposit.id },
        data: { gatewayOrderNo: gw.orderNo },
      });
    }

    const cashier = await resolveCashierDetails(gw.payInfo);

    return NextResponse.json({
      success: true,
      redirectUrl: gw.payInfo,
      mchOrderNo,
      cashier,
    });
  }

  // Fallback when WatchPay gateway is disabled in Admin Panel
  await prisma.$transaction(async (tx) => {
    await tx.linkedAccount.update({
      where: { id: account.id },
      data: { status: "INACTIVE" },
    });

    await tx.transaction.create({
      data: {
        userId: user.id,
        linkedAccountId: account.id,
        type: "DEPOSIT",
        title: `Security Deposit - ${account.type}`,
        amount: payable,
        direction: "OUT",
        status: "COMPLETED",
        referenceId: `WP-DEP-${Date.now()}`,
      },
    });

    await tx.notification.create({
      data: {
        userId: user.id,
        title: "Account Activated",
        message: `Your ${account.type} account has been activated after security deposit (₹${payable.toFixed(2)}).`,
        category: "SYSTEM",
      },
    });
  });

  return NextResponse.json({
    success: true,
    message: "Account activated successfully",
  });
}
