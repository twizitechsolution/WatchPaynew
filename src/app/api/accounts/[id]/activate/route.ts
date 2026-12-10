import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  _request: Request,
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

  const payable = Math.max(0, account.securityDepositAmount - user.bonusDiscount);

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
        title: `Security Deposit (Sandbox) - ${account.type}`,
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
        message: `Your ${account.type} account has been activated via sandbox security deposit (₹${payable.toFixed(2)}).`,
        category: "SYSTEM",
      },
    });
  });

  return NextResponse.json({
    success: true,
    message: "Account activated successfully (Sandbox Mode)",
  });
}
