import { NextResponse } from "next/server";
import { getSupportLinks } from "@/lib/supportLinks";

export async function GET() {
  const links = await getSupportLinks();
  return NextResponse.json({ success: true, links });
}
