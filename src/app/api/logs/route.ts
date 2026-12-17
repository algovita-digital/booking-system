import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { processInboundWhatsAppMessage } from "@/lib/whatsapp";
import { Booking } from "@/models/Booking";
import { MessageLog } from "@/models/MessageLog";

function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await connectDB();
    await ensureSeeded();

    const today = getTodayISO();
    const [
      logs,
      todayBookingsCount,
      confirmedBookingsCount,
      pendingBookingsCount,
      inboundWhatsAppCount,
    ] = await Promise.all([
      MessageLog.find({}).sort({ createdAt: -1 }).limit(50).lean(),
      Booking.countDocuments({ bookingDate: today, status: { $ne: "cancelled" } }),
      Booking.countDocuments({ status: "confirmed" }),
      Booking.countDocuments({ status: "pending" }),
      MessageLog.countDocuments({ direction: "inbound" }),
    ]);

    return NextResponse.json({
      logs,
      metrics: {
        todayBookingsCount,
        confirmedBookingsCount,
        pendingBookingsCount,
        inboundWhatsAppCount,
      },
    });
  } catch (error) {
    console.error("[GET /api/logs]", error);
    return NextResponse.json(
      { error: "Failed to load message logs." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      senderPhone?: string;
      messageBody?: string;
    };
    const senderPhone =
      typeof body.senderPhone === "string" && body.senderPhone.trim()
        ? body.senderPhone.trim()
        : "919847000000";
    const messageBody =
      typeof body.messageBody === "string" ? body.messageBody.trim() : "";

    if (!messageBody) {
      return NextResponse.json(
        { error: "Message text is required to test auto-reply." },
        { status: 400 }
      );
    }

    const result = await processInboundWhatsAppMessage({
      whatsappMessageId: `sim-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      senderPhone,
      messageBody,
    });

    return NextResponse.json({ result });
  } catch (error) {
    console.error("[POST /api/logs]", error);
    return NextResponse.json(
      { error: "Simulation failed." },
      { status: 500 }
    );
  }
}
