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

  const baseUrl = String(body.watchpay_base_url || saved.baseUrl || "").trim().replace(/\/+$/, "");
  const mchId = String(body.watchpay_mch_id || saved.mchId || "").trim();
  const payinKey = String(body.watchpay_payin_key || saved.payinKey || "").trim();

  if (!baseUrl || !mchId || !payinKey) {
    return NextResponse.json(
      {
        success: false,
        message: "Please enter Base URL, Merchant ID, and Payin Secret Key before testing.",
      },
      { status: 400 }
    );
  }

  const probeOrder = `TEST_PROBE_${Date.now()}`;
  const payload: Record<string, string> = {
    mch_id: mchId,
    mch_order_no: probeOrder,
    sign_type: "MD5",
  };
  payload.sign = watchpaySign(payload, payinKey);

  try {
    const endpoints = [`${baseUrl}/pay/query`, `${baseUrl}/query/pay`];
    let res: Response | null = null;
    let usedEndpoint = endpoints[0];

    for (const url of endpoints) {
      usedEndpoint = url;
      const attempt = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(payload).toString(),
        signal: AbortSignal.timeout(5000),
      });
      res = attempt;
      if (attempt.status !== 404) break;
    }

    const text = res ? await res.text() : "";
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text.slice(0, 300);
    }

    return NextResponse.json({
      success: Boolean(res?.ok),
      endpoint: usedEndpoint,
      httpStatus: res?.status || 0,
      signedWith: payload.sign.slice(0, 8) + "...",
      gatewayResponse: parsed,
      message: res?.ok
        ? `Gateway reachable (HTTP ${res.status})`
        : `Gateway returned HTTP ${res?.status || 0}`,
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "Network error connecting to WatchPay gateway",
      },
      { status: 502 }
    );
  }
}
