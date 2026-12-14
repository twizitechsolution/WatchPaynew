import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function getBankShortCode(bankName: string): string {
  const clean = bankName.trim();
  const lower = clean.toLowerCase();
  if (lower.includes("state bank") || lower === "sbi" || lower.includes("sbi")) return "SBI";
  if (lower.includes("hdfc")) return "HDFC";
  if (lower.includes("icici")) return "ICICI";
  if (lower.includes("axis")) return "AXIS";
  if (lower.includes("kotak")) return "KOTAK";
  if (lower.includes("canara")) return "CNB";
  if (lower.includes("punjab national") || lower.includes("pnb")) return "PNB";
  if (lower.includes("bank of baroda") || lower.includes("bob")) return "BOB";
  if (lower.includes("bank of india") || lower.includes("boi")) return "BOI";
  if (lower.includes("union bank")) return "UBI";
  if (lower.includes("yes bank")) return "YES";
  if (lower.includes("indusind")) return "INDUS";
  if (lower.includes("idfc")) return "IDFC";
  return clean.slice(0, 6).toUpperCase() || "BANK";
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const uidParam = searchParams.get("uid")?.trim();

  let user = await getCurrentUser();
  if (!user && uidParam) {
    user = await prisma.user.findUnique({ where: { uid: uidParam } });
  }
  if (!user) {
    user =
      (await prisma.user.findFirst({
        where: { role: "USER", accountStatus: "ACTIVE" },
        orderBy: { updatedAt: "desc" },
      })) ||
      (await prisma.user.findFirst({
        where: { role: "USER" },
        orderBy: { id: "asc" },
      }));
  }

  if (!user) {
    return NextResponse.json({ success: false, message: "No account found" }, { status: 404 });
  }

  const activeAccount =
    (await prisma.linkedAccount.findFirst({
      where: { userId: user.id, status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
    })) ||
    (await prisma.linkedAccount.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    }));

  const transactions = await prisma.transaction.findMany({
    where: {
      userId: user.id,
      type: { in: ["CREDIT", "DEBIT"] },
    },
    include: {
      linkedAccount: {
        select: {
          id: true,
          type: true,
          bankName: true,
          accountNumber: true,
          upiApp: true,
          upiId: true,
          walletApp: true,
          walletAddress: true,
          network: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 30,
  });

  const activeBankName =
    activeAccount?.bankName?.trim() ||
    activeAccount?.upiApp?.trim() ||
    activeAccount?.walletApp?.trim() ||
    "State Bank of India";

  const activeLast4 = activeAccount?.accountNumber
    ? activeAccount.accountNumber.slice(-4)
    : activeAccount?.walletAddress
      ? activeAccount.walletAddress.slice(-4)
      : activeAccount?.upiId || "0000";

  return NextResponse.json({
    success: true,
    user: {
      uid: user.uid,
      name: user.name,
      accountStatus: user.accountStatus,
    },
    activeAccount: activeAccount
      ? {
          id: activeAccount.id,
          type: activeAccount.type,
          bankName: activeBankName,
          bankShortCode: getBankShortCode(activeBankName),
          accountNumber: activeAccount.accountNumber,
          last4: activeLast4,
          upiApp: activeAccount.upiApp,
          upiId: activeAccount.upiId,
          walletApp: activeAccount.walletApp,
          walletAddress: activeAccount.walletAddress,
          network: activeAccount.network,
        }
      : null,
    transactions: transactions.map((t) => {
      const acc = t.linkedAccount;
      const bankName =
        acc?.bankName?.trim() ||
        acc?.upiApp?.trim() ||
        acc?.walletApp?.trim() ||
        activeBankName;
      const last4 = acc?.accountNumber
        ? acc.accountNumber.slice(-4)
        : acc?.walletAddress
          ? acc.walletAddress.slice(-4)
          : acc?.upiId || activeLast4;
      const grossAmount = t.direction === "IN" ? t.orderAmount ?? t.amount : t.amount;
      return {
        id: t.id,
        type: t.type,
        title: t.title,
        counterparty: t.counterparty || (t.direction === "IN" ? "Customer Payment" : "Settlement"),
        amount: grossAmount,
        commission: t.direction === "IN" ? t.amount : 0,
        direction: t.direction,
        createdAt: t.createdAt,
        accountId: acc?.id ?? activeAccount?.id ?? 0,
        accountType: acc?.type ?? activeAccount?.type ?? "SAVING",
        bankName,
        bankShortCode: getBankShortCode(bankName),
        accountNumber: acc?.accountNumber ?? activeAccount?.accountNumber ?? null,
        last4,
        upiApp: acc?.upiApp ?? activeAccount?.upiApp ?? null,
        upiId: acc?.upiId ?? activeAccount?.upiId ?? null,
        walletApp: acc?.walletApp ?? activeAccount?.walletApp ?? null,
        walletAddress: acc?.walletAddress ?? activeAccount?.walletAddress ?? null,
        network: acc?.network ?? activeAccount?.network ?? null,
      };
    }),
  });
}
