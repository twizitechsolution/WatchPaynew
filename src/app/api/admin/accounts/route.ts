import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: NextRequest) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const id = Number(body.id);
  const status = String(body.status || "");
  if (!id || !["ACTIVE", "INACTIVE", "PENDING_ACTIVATION"].includes(status)) {
    return NextResponse.json({ success: false, message: "Invalid request" }, { status: 400 });
  }

  const account = await prisma.linkedAccount.update({
    where: { id },
    data: { status },
  });

  return NextResponse.json({ success: true, account });
}
