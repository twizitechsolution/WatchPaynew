import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { loginSchema } from "@/lib/validators";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.issues[0]?.message || "Invalid credentials" },
        { status: 400 }
      );
    }

    const { mobile, password } = parsed.data;
    const user = await prisma.user.findUnique({ where: { mobile } });
    if (!user) {
      return NextResponse.json(
        { success: false, message: "Invalid mobile number or password" },
        { status: 401 }
      );
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { success: false, message: "Invalid mobile number or password" },
        { status: 401 }
      );
    }

    await createSession(user.id);
    await prisma.auditLog.create({
      data: { userId: user.id, action: "LOGIN", details: `User ${user.uid} logged in` },
    });

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        uid: user.uid,
        name: user.name,
        mobile: user.mobile,
        role: user.role,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}
