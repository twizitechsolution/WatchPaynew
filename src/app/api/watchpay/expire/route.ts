import { NextResponse } from "next/server";
import { expireStalePendingDeposits } from "@/lib/watchpay";

export async function POST() {
  const result = await expireStalePendingDeposits();
  return NextResponse.json({ success: true, ...result });
}
