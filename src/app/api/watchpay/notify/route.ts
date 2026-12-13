import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  approveDepositAtomically,
  getWatchPaySettings,
  watchpayVerify,
} from "@/lib/watchpay";

async function parseIncomingBody(request: Request): Promise<Record<string, string>> {
  const contentType = request.headers.get("content-type") || "";
  const raw = await request.text();
  if (!raw) return {};

  if (contentType.includes("application/json")) {
    try {
      const json = JSON.parse(raw) as Record<string, unknown>;
      const out: Record<string, string> = {};
      for (const [k, v] of Object.entries(json)) {
        if (v !== null && v !== undefined) out[k] = String(v);
      }
      return out;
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

  if (!settings.payinKey || !watchpayVerify(params, settings.payinKey)) {
    return new NextResponse("invalid sign", {
      status: 400,
      headers: { "Content-Type": "text/plain" },
    });
  }

  const mchOrderNo = String(params.mch_order_no || params.mchOrderNo || "").trim();
  const tradeResult = String(params.tradeResult || "");
  const gatewayOrderNo = params.orderNo ? String(params.orderNo) : null;
  const utrRef = params.utr ? String(params.utr) : params.merTransferId ? String(params.merTransferId) : null;

  if (mchOrderNo) {
    const deposit = await prisma.deposit.findUnique({
      where: { mchOrderNo },
    });

    if (deposit && deposit.status === "pending" && tradeResult === "1") {
      await approveDepositAtomically({
        depositId: deposit.id,
        utrRef,
        gatewayOrderNo,
        adminNote: "Auto-approved via WatchPay webhook",
      });
    } else if (deposit && deposit.status === "pending" && (tradeResult === "2" || tradeResult === "3")) {
      await prisma.deposit.updateMany({
        where: { id: deposit.id, status: "pending" },
        data: {
          status: "failed",
          gatewayOrderNo: gatewayOrderNo ?? deposit.gatewayOrderNo,
          adminNote: "Payment failed at WatchPay gateway",
          processedAt: new Date(),
        },
      });
    }
  }

  return new NextResponse("success", {
    status: 200,
    headers: { "Content-Type": "text/plain" },
  });
}
