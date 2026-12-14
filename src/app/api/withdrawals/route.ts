import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { withdrawalSchema } from "@/lib/validators";
import { maskAccountNumber } from "@/lib/format";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const [accounts, withdrawals] = await Promise.all([
    prisma.withdrawalAccount.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        type: true,
        holderName: true,
        bankName: true,
        accountNumber: true,
        ifscCode: true,
        upiApp: true,
        upiId: true,
      },
    }),
    prisma.withdrawal.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return NextResponse.json({
    success: true,
    availableBalance: user.commissionWallet,
    commissionWallet: user.commissionWallet,
    accounts,
    withdrawals,
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = withdrawalSchema.safeParse({
      linkedAccountId: Number(body.linkedAccountId),
      amount: Number(body.amount),
    });

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.issues[0]?.message || "Invalid withdrawal request" },
        { status: 400 }
      );
    }

    const { linkedAccountId, amount } = parsed.data;

    if (amount > user.commissionWallet) {
      return NextResponse.json(
        { success: false, message: "Insufficient commission wallet balance" },
        { status: 400 }
      );
    }

    const account = await prisma.withdrawalAccount.findFirst({
      where: { id: linkedAccountId, userId: user.id },
    });

    if (!account) {
      return NextResponse.json({ success: false, message: "Selected withdrawal account not found" }, { status: 404 });
    }

    const methodLabel =
      account.type === "UPI"
        ? `UPI · ${account.upiId || "UPI"}`
        : `${account.bankName || "Bank"} · ${maskAccountNumber(account.accountNumber)}`;

    const result = await prisma.$transaction(async (tx) => {
      const updatedUser = await tx.user.update({
        where: { id: user.id },
        data: {
          commissionWallet: { decrement: amount },
        },
      });

      const refId = `WP-WDR-${Date.now()}`;

      const withdrawal = await tx.withdrawal.create({
        data: {
          userId: user.id,
          withdrawalAccountId: account.id,
          amount,
          methodLabel,
          status: "PENDING",
        },
      });

      await tx.transaction.create({
        data: {
          userId: user.id,
          type: "WITHDRAWAL",
          title: `Paid / Sent via ${methodLabel}`,
          amount,
          direction: "OUT",
          status: "PENDING",
          referenceId: refId,
        },
      });

      await tx.notification.create({
        data: {
          userId: user.id,
          title: "Withdrawal Pending",
          message: `Withdrawal request of ₹${amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })} to ${methodLabel} is pending admin approval.`,
          category: "ACTIVITY",
        },
      });

      return { updatedUser, withdrawal };
    });

    return NextResponse.json({
      success: true,
      availableBalance: result.updatedUser.commissionWallet,
      commissionWallet: result.updatedUser.commissionWallet,
      withdrawal: result.withdrawal,
      message: "Withdrawal request submitted (Pending Admin Approval)",
    });
  } catch (err) {
    console.error("Withdrawal error:", err);
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const id = Number(body.id);
  const status = body.status === "COMPLETED" ? "COMPLETED" : body.status === "REJECTED" ? "REJECTED" : null;
  const rejectReason = typeof body.rejectReason === "string" ? body.rejectReason.trim() : "";

  if (!id || !status) {
    return NextResponse.json({ success: false, message: "Invalid request" }, { status: 400 });
  }

  const existing = await prisma.withdrawal.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ success: false, message: "Withdrawal not found" }, { status: 404 });
  }
  if (existing.status !== "PENDING") {
    return NextResponse.json({ success: false, message: `Withdrawal is already ${existing.status}` }, { status: 400 });
  }

  await prisma.$transaction(async (tx) => {
    await tx.withdrawal.update({
      where: { id: existing.id },
      data: {
        status,
        rejectReason: status === "REJECTED" ? rejectReason || "Rejected by Admin" : null,
      },
    });

    if (status === "COMPLETED") {
      await tx.user.update({
        where: { id: existing.userId },
        data: { totalWithdraw: { increment: existing.amount } },
      });
      await tx.transaction.updateMany({
        where: {
          userId: existing.userId,
          type: "WITHDRAWAL",
          amount: existing.amount,
          status: "PENDING",
        },
        data: { status: "COMPLETED" },
      });
      await tx.notification.create({
        data: {
          userId: existing.userId,
          title: "Withdrawal Approved",
          message: `Your withdrawal of ₹${existing.amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })} to ${existing.methodLabel} has been approved.`,
          category: "DEBIT",
        },
      });
    } else {
      await tx.user.update({
        where: { id: existing.userId },
        data: { commissionWallet: { increment: existing.amount } },
      });
      await tx.transaction.updateMany({
        where: {
          userId: existing.userId,
          type: "WITHDRAWAL",
          amount: existing.amount,
          status: "PENDING",
        },
        data: { status: "FAILED" },
      });
      await tx.notification.create({
        data: {
          userId: existing.userId,
          title: "Withdrawal Rejected",
          message: `Withdrawal of ₹${existing.amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })} was rejected${rejectReason ? `: ${rejectReason}` : ""}. Amount refunded to commission wallet.`,
          category: "ACTIVITY",
        },
      });
    }
  });

  return NextResponse.json({ success: true, message: `Withdrawal ${status.toLowerCase()}` });
}
