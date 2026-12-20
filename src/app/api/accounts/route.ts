import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createAccountSchema } from "@/lib/validators";
import { getAccountAmounts, type AccountTypeKey } from "@/lib/amountSettings";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const rawAccounts = await prisma.linkedAccount.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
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

  const statusRank: Record<string, number> = {
    ACTIVE: 0,
    INACTIVE: 1,
    RUNNING_FEE_PENDING: 2,
    PENDING_ACTIVATION: 3,
  };
  const accounts = [...rawAccounts].sort(
    (a, b) => (statusRank[a.status] ?? 3) - (statusRank[b.status] ?? 3)
  );

  return NextResponse.json({ success: true, accounts });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = createAccountSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.issues[0]?.message || "Invalid account data" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const pinHash = await bcrypt.hash(d.accountPin, 10);
    const isCrypto = d.type === "USDT_TRC20" || d.type === "USDT_BEP20";
    const networkLabel =
      d.type === "USDT_TRC20" ? "TRON (TRC20)" : d.type === "USDT_BEP20" ? "BSC (BEP20)" : null;

    const amounts = await getAccountAmounts();
    const typeKey = d.type as AccountTypeKey;
    const securityDepositAmount = amounts.deposits[typeKey] ?? (isCrypto ? 15000 : 2000);
    const runningFeeAmount = amounts.runningFees[typeKey] ?? 0;

    const account = await prisma.linkedAccount.create({
      data: {
        userId: user.id,
        type: d.type,
        status: "PENDING_ACTIVATION",
        holderName: d.holderName || null,
        bankName: d.bankName || null,
        accountNumber: d.accountNumber || null,
        ifscCode: d.ifscCode ? d.ifscCode.toUpperCase() : null,
        branchName: d.branchName || null,
        registeredMobile: d.registeredMobile,
        upiApp: d.upiApp || null,
        upiId: d.upiId || null,
        walletApp: isCrypto ? d.walletApp || null : null,
        walletAddress: isCrypto ? d.walletAddress || null : null,
        walletQrUrl: isCrypto ? d.walletQrUrl || null : null,
        network: networkLabel,
        accountPinHash: pinHash,
        securityDepositAmount,
        runningFeeAmount,
        isRunningFeePaid: runningFeeAmount <= 0,
      },
    });

    await prisma.notification.create({
      data: {
        userId: user.id,
        title: "Account Added",
        message: `New ${d.type} account added and awaiting security deposit activation.`,
        category: "SYSTEM",
      },
    });

    return NextResponse.json({ success: true, account }, { status: 201 });
  } catch (err) {
    console.error("Create account error:", err);
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}
