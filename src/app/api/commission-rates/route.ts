import { NextResponse } from "next/server";
import { getCommissionRates } from "@/lib/commissionRates";

export async function GET() {
  const rates = await getCommissionRates();
  return NextResponse.json({ success: true, rates });
}
