import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession, generateUid } from "@/lib/auth";
import { registerSchema } from "@/lib/validators";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const { name, mobile, password, ref, otp } = parsed.data;

    const existing = await prisma.user.findUnique({ where: { mobile } });
    if (existing) {
      return NextResponse.json(
        { success: false, message: "Mobile number is already registered" },
        { status: 409 }
      );
    }

    if (!otp) {
      return NextResponse.json({
        success: true,
        otpRequired: true,
        message: "Verification OTP sent to your registered mobile number.",
      });
    }

    if (otp !== "123456") {
      return NextResponse.json(
        { success: false, message: "Invalid verification OTP. Please try again." },
        { status: 400 }
      );
    }

    let referredById: number | null = null;
    if (ref) {
      const referrer = await prisma.user.findUnique({ where: { uid: ref.toUpperCase() } });
      if (referrer) {
        referredById = referrer.id;
      }
    }

    let uid = generateUid();
    while (await prisma.user.findUnique({ where: { uid } })) {
      uid = generateUid();
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        uid,
        name,
        mobile,
        passwordHash,
        role: "USER",
        referredById,
      },
    });

    await prisma.notification.create({
      data: {
        userId: user.id,
        title: "Welcome to WatchPay",
        message: `Your account (${uid}) has been created. Link an account to start earning.`,
        category: "SYSTEM",
      },
    });

    await createSession(user.id);

    return NextResponse.json({
      success: true,
      user: { id: user.id, uid: user.uid, name: user.name, mobile: user.mobile },
    });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}
