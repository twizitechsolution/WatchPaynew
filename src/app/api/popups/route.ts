import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const popups = await prisma.loginPopup.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    });
    return NextResponse.json({ success: true, popups });
  } catch (error) {
    console.error("Get popups error:", error);
    return NextResponse.json({ success: false, popups: [] }, { status: 500 });
  }
}
