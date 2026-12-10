import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return null;
  return user;
}

export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }
  const popups = await prisma.loginPopup.findMany({
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
  });
  return NextResponse.json({ success: true, popups });
}

export async function POST(req: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  const title = String(body.title || "").trim();
  const message = String(body.message || "").trim();
  if (!title || !message) {
    return NextResponse.json(
      { success: false, message: "Title and message are required." },
      { status: 400 }
    );
  }

  const popup = await prisma.loginPopup.create({
    data: {
      badge: String(body.badge || "NOTICE").trim() || "NOTICE",
      title,
      message,
      imageUrl: body.imageUrl ? String(body.imageUrl).trim() : null,
      buttonText: String(body.buttonText || "Confirm & Next").trim() || "Confirm & Next",
      isActive: body.isActive !== false,
      sortOrder: Number(body.sortOrder) || 0,
    },
  });

  return NextResponse.json({ success: true, popup });
}

export async function PATCH(req: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  const id = Number(body.id);
  if (!id) {
    return NextResponse.json({ success: false, message: "Invalid ID" }, { status: 400 });
  }

  const data: Record<string, unknown> = {};
  if (typeof body.badge === "string") data.badge = body.badge.trim();
  if (typeof body.title === "string") data.title = body.title.trim();
  if (typeof body.message === "string") data.message = body.message.trim();
  if (body.imageUrl !== undefined) data.imageUrl = body.imageUrl ? String(body.imageUrl).trim() : null;
  if (typeof body.buttonText === "string") data.buttonText = body.buttonText.trim();
  if (typeof body.isActive === "boolean") data.isActive = body.isActive;
  if (typeof body.sortOrder === "number") data.sortOrder = body.sortOrder;

  const popup = await prisma.loginPopup.update({
    where: { id },
    data,
  });

  return NextResponse.json({ success: true, popup });
}

export async function DELETE(req: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }
  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!id) {
    return NextResponse.json({ success: false, message: "Invalid ID" }, { status: 400 });
  }
  await prisma.loginPopup.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
