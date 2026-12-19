import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  approveDepositAtomically,
  getWatchPaySettings,
  watchpayVerify,
} from "@/lib/watchpay";

async function parseIncomingBody(
  request: Request
): Promise<Record<string, string | number | boolean | null | undefined>> {
  const contentType = request.headers.get("content-type") || "";
  const raw = await request.text();
  if (!raw) return {};

  if (contentType.includes("application/json") || raw.trim().startsWith("{")) {
    try {
      return JSON.parse(raw) as Record<
        string,
        string | number | boolean | null | undefined
      >;
    } catch {
      return {};
    }
  }

  const sp = new URLSearchParams(raw);
  const out: Record<string, string> = {};
  sp.forEach((v, k) => {
    out[k] = v;
  });
  return out;
}

export async function POST(request: Request) {
  const params = await parseIncomingBody(request);
  const settings = await getWatchPaySettings();

  if (!settings.apiSecret || !watchpayVerify(params, settings.apiSecret)) {
    return new NextResponse("invalid sign", {
      status: 400,
      headers: { "Content-Type": "text/plain" },
    });
  }

  const mchOrderNo = String(
    params.merchant_order_id || params.mch_order_no || ""
  ).trim();
  const status = String(params.status || "").trim().toUpperCase();
  const gatewayOrderNo = params.platform_order_id
    ? String(params.platform_order_id)
    : params.gateway_order_no
      ? String(params.gateway_order_no)
      : null;
  const utrRef = params.utr ? String(params.utr) : null;

  if (mchOrderNo) {
    const deposit = await prisma.deposit.findUnique({
      where: { mchOrderNo },
    });

    if (
      deposit &&
      deposit.status === "pending" &&
      (status === "SUCCESS" || status === "PAID" || status === "COMPLETED")
    ) {
      await approveDepositAtomically({
        depositId: deposit.id,
        utrRef,
        gatewayOrderNo,
        adminNote: "Auto-approved via WatchPay webhook",
      });
    } else if (
      deposit &&
      deposit.status === "pending" &&
      (status === "FAILED" || status === "EXPIRED" || status === "CANCELLED")
    ) {
      await prisma.$transaction([
        prisma.deposit.updateMany({
          where: { id: deposit.id, status: "pending" },
          data: {
            status: "failed",
            gatewayOrderNo: gatewayOrderNo ?? deposit.gatewayOrderNo,
            adminNote: "Payment failed at WatchPay gateway",
            processedAt: new Date(),
          },
        }),
        prisma.transaction.updateMany({
          where: {
            userId: deposit.userId,
            referenceId: deposit.mchOrderNo,
            type: "DEPOSIT",
          },
          data: { status: "FAILED" },
        }),
      ]);
    }
  }

  return new NextResponse("success", {
    status: 200,
    headers: { "Content-Type": "text/plain" },
  });
}
