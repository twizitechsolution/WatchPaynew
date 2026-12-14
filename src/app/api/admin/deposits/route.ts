import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { approveDepositAtomically } from "@/lib/watchpay";

export async function POST(req: NextRequest) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const id = Number(body.id);
  const action = body.action === "approve" ? "approve" : body.action === "reject" ? "reject" : null;
  const reason = typeof body.reason === "string" ? body.reason.trim() : "";

  if (!id || !action) {
    return NextResponse.json({ success: false, message: "Invalid request" }, { status: 400 });
  }

  const deposit = await prisma.deposit.findUnique({ where: { id } });
  if (!deposit) {
    return NextResponse.json({ success: false, message: "Deposit order not found" }, { status: 404 });
  }
  if (deposit.status !== "pending") {
    return NextResponse.json(
      { success: false, message: `Deposit is already ${deposit.status}` },
      { status: 400 }
    );
  }

  if (action === "approve") {
    const ok = await approveDepositAtomically({
      depositId: deposit.id,
      adminNote: "Manually approved by Admin",
    });
    if (!ok) {
      return NextResponse.json({ success: false, message: "Unable to approve deposit" }, { status: 400 });
    }
    return NextResponse.json({ success: true, message: "Deposit approved & account activated" });
  }

  await prisma.$transaction([
    prisma.deposit.update({
      where: { id: deposit.id },
      data: {
        status: "rejected",
        adminNote: reason || "Rejected by Admin",
        processedAt: new Date(),
      },
    }),
    prisma.transaction.updateMany({
      where: {
        userId: deposit.userId,
        referenceId: deposit.mchOrderNo,
        type: "DEPOSIT",
      },
      data: { status: "REJECTED" },
    }),
  ]);

  return NextResponse.json({ success: true, message: "Deposit rejected" });
}
