import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  approveDepositAtomically,
  bindWatchPayUtr,
  getWatchPaySettings,
  queryWatchPayOrder,
} from "@/lib/watchpay";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const order = String(body.order || "").trim();
  const utr = String(body.utr || "").trim();

  if (!order || utr.length < 8) {
    return NextResponse.json(
      { success: false, message: "Please enter a valid UTR / Reference number" },
      { status: 400 }
    );
  }

  const deposit = await prisma.deposit.findFirst({
    where: { mchOrderNo: order, userId: user.id },
  });
  if (!deposit) {
    return NextResponse.json({ success: false, message: "Deposit order not found" }, { status: 404 });
  }
  if (deposit.status === "approved") {
    return NextResponse.json({ success: true, status: "approved", message: "Already approved" });
  }

  const settings = await getWatchPaySettings();
  const bindRes = await bindWatchPayUtr(settings, deposit.mchOrderNo, utr);
  if (!bindRes.success) {
    return NextResponse.json({ success: false, message: bindRes.message }, { status: 400 });
  }

  await prisma.deposit.update({
    where: { id: deposit.id },
    data: { utrRef: utr },
  });

  const q = await queryWatchPayOrder(settings, deposit.mchOrderNo);
  if (q?.paid) {
    await approveDepositAtomically({
      depositId: deposit.id,
      utrRef: q.utrRef || utr,
      gatewayOrderNo: q.gatewayOrderNo,
      adminNote: "Auto-approved via WatchPay UTR verification",
    });
    return NextResponse.json({
      success: true,
      status: "approved",
      message: "Payment verified! Account activated.",
    });
  }

  return NextResponse.json({
    success: true,
    status: deposit.status,
    message: bindRes.message,
  });
}
