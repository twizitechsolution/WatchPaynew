import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const accountId = Number(id);
  const account = await prisma.linkedAccount.findFirst({
    where: { id: accountId, userId: user.id },
  });

  if (!account) {
    return NextResponse.json({ success: false, message: "Account not found" }, { status: 404 });
  }

  if (account.status === "PENDING_ACTIVATION") {
    return NextResponse.json(
      { success: false, message: "Please pay the security deposit first" },
      { status: 400 }
    );
  }
  if (account.status === "RUNNING_FEE_PENDING") {
    return NextResponse.json(
      { success: false, message: "Please pay the running fees before starting this account" },
      { status: 400 }
    );
  }

  const nextStatus = account.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
  const updated = await prisma.linkedAccount.update({
    where: { id: account.id },
    data: { status: nextStatus },
  });

  return NextResponse.json({
    success: true,
    status: updated.status,
    message: nextStatus === "ACTIVE" ? "Account is now running" : "Account stopped",
  });
}
