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
    availableBalance: user.availableBalance,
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

    if (amount > user.availableBalance) {
      return NextResponse.json(
        { success: false, message: "Insufficient available balance" },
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
          availableBalance: { decrement: amount },
          totalWithdraw: { increment: amount },
        },
      });

      const withdrawal = await tx.withdrawal.create({
        data: {
          userId: user.id,
          withdrawalAccountId: account.id,
          amount,
          methodLabel,
          status: "COMPLETED",
        },
      });

      await tx.transaction.create({
        data: {
          userId: user.id,
          type: "WITHDRAWAL",
          title: `Withdrawal - ${methodLabel}`,
          amount,
          direction: "OUT",
          status: "COMPLETED",
          referenceId: `WP-WDR-${Date.now()}`,
        },
      });

      await tx.notification.create({
        data: {
          userId: user.id,
          title: "Withdrawal Completed",
          message: `₹${amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })} withdrawn to ${methodLabel}.`,
          category: "ACTIVITY",
        },
      });

      return { updatedUser, withdrawal };
    });

    return NextResponse.json({
      success: true,
      availableBalance: result.updatedUser.availableBalance,
      withdrawal: result.withdrawal,
      message: "Withdrawal processed successfully",
    });
  } catch (err) {
    console.error("Withdrawal error:", err);
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}
