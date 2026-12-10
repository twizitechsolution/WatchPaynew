import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  let config = await prisma.smsForwarderConfig.findUnique({
    where: { userId: user.id },
  });

  if (!config) {
    config = await prisma.smsForwarderConfig.create({
      data: {
        userId: user.id,
        mobile: user.mobile,
      },
    });
  }

  return NextResponse.json({ success: true, config });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const mobile =
    typeof body.mobile === "string"
      ? body.mobile.replace(/\D/g, "").slice(0, 10)
      : undefined;

  const data: Record<string, unknown> = {};
  if (mobile !== undefined) data.mobile = mobile;
  if (typeof body.forwardSms === "boolean") data.forwardSms = body.forwardSms;
  if (typeof body.autoStartup === "boolean") data.autoStartup = body.autoStartup;
  if (typeof body.batteryOptimization === "boolean")
    data.batteryOptimization = body.batteryOptimization;
  if (typeof body.hideRecent === "boolean") data.hideRecent = body.hideRecent;
  if (typeof body.cactusKeepAlive === "boolean") data.cactusKeepAlive = body.cactusKeepAlive;

  const config = await prisma.smsForwarderConfig.upsert({
    where: { userId: user.id },
    update: data,
    create: {
      userId: user.id,
      mobile: mobile ?? user.mobile,
      forwardSms: Boolean(body.forwardSms),
      autoStartup: Boolean(body.autoStartup),
      batteryOptimization: Boolean(body.batteryOptimization),
      hideRecent: Boolean(body.hideRecent),
      cactusKeepAlive: Boolean(body.cactusKeepAlive),
    },
  });

  return NextResponse.json({ success: true, config });
}
