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
      securityDepositAmount: true,
      createdAt: true,
    },
  });

  if (!account) {
    return NextResponse.json({ success: false, message: "Account not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true, account, bonusDiscount: user.bonusDiscount });
}
