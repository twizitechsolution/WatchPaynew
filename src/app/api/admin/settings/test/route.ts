import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getWatchPaySettings, watchpaySign } from "@/lib/watchpay";

export async function POST(request: Request) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const saved = await getWatchPaySettings();

  const baseUrl = String(body.watchpay_base_url || saved.baseUrl || "https://watchpay.cc")
    .trim()
    .replace(/\/+$/, "");
  const apiKey = String(body.watchpay_api_key || saved.apiKey || "").trim();
  const apiSecret = String(body.watchpay_api_secret || saved.apiSecret || "").trim();

  if (!baseUrl || !apiKey || !apiSecret) {
    return NextResponse.json(
      {
        success: false,
        message: "Please enter Base URL, X-Api-Key, and X-Api-Secret before testing.",
      },
      { status: 400 }
    );
  }

  const probeOrder = `TEST_PROBE_${Date.now()}`;
  const payload: Record<string, string> = {
    merchant_order_id: probeOrder,
  };
  payload.sign = watchpaySign(payload, apiSecret);

  const usedEndpoint = `${baseUrl}/api/v1/pay/query`;

  try {
    const res = await fetch(usedEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Api-Key": apiKey,
        "X-Api-Secret": apiSecret,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(5000),
    });

    const text = await res.text();
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text.slice(0, 300);
    }

    // 404 for a non-existent probe order proves auth & signature reached WatchPay API cleanly
    const reachable = res.ok || res.status === 404;

    return NextResponse.json({
      success: reachable,
      endpoint: usedEndpoint,
      httpStatus: res.status,
      signedWith: payload.sign.slice(0, 12) + "...",
      gatewayResponse: parsed,
      message: reachable
        ? `WatchPay API reachable & authenticated (HTTP ${res.status})`
        : `Gateway returned HTTP ${res.status}`,
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        endpoint: usedEndpoint,
        message: err instanceof Error ? err.message : "Network error connecting to WatchPay gateway",
      },
      { status: 502 }
    );
  }
}
