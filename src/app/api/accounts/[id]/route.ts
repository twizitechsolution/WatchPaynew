import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const accountId = Number(id);
  if (!Number.isInteger(accountId) || accountId <= 0) {
    return NextResponse.json({ success: false, message: "Invalid account ID" }, { status: 400 });
  }

  const account = await prisma.linkedAccount.findFirst({
    where: { id: accountId, userId: user.id },
    select: {
      id: true,
      type: true,
      status: true,
      holderName: true,
      bankName: true,
      accountNumber: true,
      ifscCode: true,
      branchName: true,
      registeredMobile: true,
      upiApp: true,
      upiId: true,
      walletApp: true,
      walletAddress: true,
      walletQrUrl: true,
      network: true,
      securityDepositAmount: true,
      runningFeeAmount: true,
      isRunningFeePaid: true,
      createdAt: true,
    },
  });

  if (!account) {
    return NextResponse.json({ success: false, message: "Account not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true, account, bonusDiscount: user.bonusDiscount });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const accountId = Number(id);
  if (!Number.isInteger(accountId) || accountId <= 0) {
    return NextResponse.json({ success: false, message: "Invalid account ID" }, { status: 400 });
  }

  const account = await prisma.linkedAccount.findFirst({
    where: { id: accountId, userId: user.id },
  });

  if (!account) {
    return NextResponse.json({ success: false, message: "Account not found" }, { status: 404 });
  }

  await prisma.$transaction(async (tx) => {
    await tx.transaction.updateMany({
      where: { linkedAccountId: account.id },
      data: { linkedAccountId: null },
    });

    await tx.linkedAccount.delete({
      where: { id: account.id },
    });

    const remainingActive = await tx.linkedAccount.count({
      where: { userId: user.id, status: "ACTIVE" },
    });
    if (remainingActive === 0 && user.accountStatus === "ACTIVE") {
      await tx.user.update({
        where: { id: user.id },
        data: { accountStatus: "STOPPED" },
      });
    }
  });

  return NextResponse.json({ success: true, message: "Account deleted successfully" });
}
