import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const accounts = await prisma.withdrawalAccount.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ success: true, accounts });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const type = body.type === "UPI" ? "UPI" : "BANK";

  if (type === "UPI") {
    const upiId = String(body.upiId || "").trim();
    const upiApp = String(body.upiApp || "PhonePe").trim();
    if (!upiId.includes("@")) {
      return NextResponse.json(
        { success: false, message: "Please enter a valid UPI ID (e.g. name@upi)." },
        { status: 400 }
      );
    }

    const account = await prisma.withdrawalAccount.create({
      data: {
        userId: user.id,
        type: "UPI",
        upiApp,
        upiId,
        holderName: body.holderName ? String(body.holderName).trim() : user.name,
      },
    });
    return NextResponse.json({ success: true, account, message: "Withdrawal UPI added." });
  }

  const holderName = String(body.holderName || "").trim();
  const bankName = String(body.bankName || "").trim();
  const accountNumber = String(body.accountNumber || "").replace(/\s+/g, "");
  const ifscCode = String(body.ifscCode || "").trim().toUpperCase();

  if (!holderName || !bankName) {
    return NextResponse.json(
      { success: false, message: "Account holder name and bank name are required." },
      { status: 400 }
    );
  }
  if (!/^\d{6,20}$/.test(accountNumber)) {
    return NextResponse.json(
      { success: false, message: "Account number must be 6-20 digits." },
      { status: 400 }
    );
  }
  if (!/^[A-Z0-9]{11}$/.test(ifscCode)) {
    return NextResponse.json(
      { success: false, message: "IFSC code must be 11 alphanumeric characters." },
      { status: 400 }
    );
  }

  const account = await prisma.withdrawalAccount.create({
    data: {
      userId: user.id,
      type: "BANK",
      holderName,
      bankName,
      accountNumber,
      ifscCode,
    },
  });

  return NextResponse.json({ success: true, account, message: "Withdrawal bank account added." });
}
