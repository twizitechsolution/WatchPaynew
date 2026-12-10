import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { supportTicketSchema } from "@/lib/validators";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const tickets = await prisma.supportTicket.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });

  return NextResponse.json({ success: true, tickets });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = supportTicketSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.issues[0]?.message || "Invalid ticket data" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const ticket = await prisma.supportTicket.create({
      data: {
        userId: user.id,
        category: d.category,
        uidRef: d.uidRef || user.uid,
        transactionRef: d.transactionRef || null,
        subject: d.subject,
        description: d.description,
        attachmentUrl: d.attachmentUrl || null,
        status: "OPEN",
        messages: {
          create: {
            senderRole: "USER",
            message: d.description,
          },
        },
      },
      include: { messages: true },
    });

    await prisma.notification.create({
      data: {
        userId: user.id,
        title: "Support Ticket Created",
        message: `Ticket #${ticket.id} (${ticket.subject}) has been submitted.`,
        category: "SYSTEM",
      },
    });

    return NextResponse.json({ success: true, ticket }, { status: 201 });
  } catch (err) {
    console.error("Create ticket error:", err);
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}
