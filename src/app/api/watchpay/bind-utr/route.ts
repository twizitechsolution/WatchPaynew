import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  approveDepositAtomically,
  bindWatchPayUtr,
  getWatchPaySettings,
  queryWatchPayOrder,
  submitCashierUtr,
} from "@/lib/watchpay";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const order = String(body.order || "").trim();
  const utr = String(body.utr || "").trim();
  const cashierOrderNo = String(body.cashierOrderNo || "").trim();

  if (!order || !/^\d{12}$/.test(utr)) {
    return NextResponse.json(
      { success: false, message: "Please enter a valid 12-digit UTR number" },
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
  let submitMessage = "UTR submitted successfully";

  if (cashierOrderNo) {
    const cashierRes = await submitCashierUtr(cashierOrderNo, utr);
    if (!cashierRes.success) {
      // Fallback to WatchPay bind-utr if cashier submit rejected
      const fallback = await bindWatchPayUtr(settings, deposit.mchOrderNo, utr);
      if (!fallback.success) {
        return NextResponse.json({ success: false, message: cashierRes.message }, { status: 400 });
      }
      submitMessage = fallback.message;
    } else {
      submitMessage = cashierRes.message;
      // Best-effort sync with WatchPay bind-utr without failing on upstream 405
      void bindWatchPayUtr(settings, deposit.mchOrderNo, utr).catch(() => {});
    }
  } else {
    const bindRes = await bindWatchPayUtr(settings, deposit.mchOrderNo, utr);
    if (!bindRes.success) {
      return NextResponse.json({ success: false, message: bindRes.message }, { status: 400 });
    }
    submitMessage = bindRes.message;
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
    message: submitMessage,
  });
}
