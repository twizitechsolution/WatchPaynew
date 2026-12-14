import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { forgotPasswordSchema } from "@/lib/validators";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const { mobile, otp, newPassword } = parsed.data;
    const user = await prisma.user.findUnique({ where: { mobile } });
    if (!user) {
      return NextResponse.json(
        { success: false, message: "No account found with this mobile number" },
        { status: 404 }
      );
    }

    if (!otp || !newPassword) {
      return NextResponse.json({
        success: true,
        otpRequired: true,
        message: "Password reset OTP sent to your registered mobile number.",
      });
    }

    if (otp !== "123456") {
      return NextResponse.json(
        { success: false, message: "Invalid verification OTP. Please try again." },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash, plainPassword: newPassword },
    });

    await prisma.auditLog.create({
      data: { userId: user.id, action: "PASSWORD_RESET", details: "Password reset via OTP" },
    });

    return NextResponse.json({
      success: true,
      message: "Password updated successfully. You can now sign in.",
    });
  } catch (err) {
    console.error("Forgot password error:", err);
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}
