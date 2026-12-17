import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { normalizePhone } from "@/lib/presets";
import { ensureSeeded } from "@/lib/seed";
import { Booking, type BookingSource, type BookingStatus } from "@/models/Booking";
import { BusinessConfig } from "@/models/BusinessConfig";
import { Offering } from "@/models/Offering";

const VALID_STATUSES: BookingStatus[] = [
  "pending",
  "confirmed",
  "completed",
  "cancelled",
];

function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export async function GET(request: NextRequest) {
  try {
    await connectDB();
    await ensureSeeded();

    const params = request.nextUrl.searchParams;
    const isAvailabilityCheck = params.get("availability") === "1";

    if (isAvailabilityCheck) {
      const offeringId = params.get("offeringId") ?? "";
      const bookingDate = params.get("bookingDate") ?? "";

      if (!mongoose.Types.ObjectId.isValid(offeringId) || !/^\d{4}-\d{2}-\d{2}$/.test(bookingDate)) {
        return NextResponse.json({ bookedSlots: [] });
      }

      const activeBookings = await Booking.find({
        offeringId,
        bookingDate,
        status: { $in: ["pending", "confirmed"] },
      })
        .select("timeSlot -_id")
        .lean();

      return NextResponse.json({
        bookedSlots: activeBookings.map((b) => b.timeSlot),
      });
    }

    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const statusFilter = params.get("status") ?? "all";
    const rangeFilter = params.get("range") ?? "all";
    const query: Record<string, unknown> = {};

    if (
      statusFilter !== "all" &&
      VALID_STATUSES.includes(statusFilter as BookingStatus)
    ) {
      query.status = statusFilter;
    }

    const today = getTodayISO();
    if (rangeFilter === "today") {
      query.bookingDate = today;
    } else if (rangeFilter === "upcoming") {
      query.bookingDate = { $gte: today };
    }

    const bookings = await Booking.find(query)
      .sort({ bookingDate: 1, createdAt: -1 })
      .limit(200)
      .lean();

    return NextResponse.json({ bookings, today });
  } catch (error) {
    console.error("[GET /api/bookings]", error);
    return NextResponse.json(
      { error: "Failed to load bookings." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await connectDB();
    await ensureSeeded();

    const body = (await request.json()) as Record<string, unknown>;
    const customerName =
      typeof body.customerName === "string" ? body.customerName.trim() : "";
    const rawPhone =
      typeof body.customerPhone === "string" ? body.customerPhone.trim() : "";
    const customerPhone = normalizePhone(rawPhone);
    const offeringId =
      typeof body.offeringId === "string" ? body.offeringId.trim() : "";
    const bookingDate =
      typeof body.bookingDate === "string" ? body.bookingDate.trim() : "";
    const timeSlot =
      typeof body.timeSlot === "string" ? body.timeSlot.trim() : "";
    const notes = typeof body.notes === "string" ? body.notes.trim() : "";
    const source: BookingSource =
      body.source === "whatsapp" ? "whatsapp" : "web";

    if (!customerName || customerName.length < 2) {
      return NextResponse.json(
        { error: "Please enter your full name." },
        { status: 400 }
      );
    }

    const phoneDigits = customerPhone.replace(/\D/g, "");
    if (phoneDigits.length < 8 || phoneDigits.length > 15) {
      return NextResponse.json(
        { error: "Please enter a valid mobile / WhatsApp number." },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(offeringId)) {
      return NextResponse.json(
        { error: "Please select a valid service or batch." },
        { status: 400 }
      );
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(bookingDate)) {
      return NextResponse.json(
        { error: "Please pick a valid booking date." },
        { status: 400 }
      );
    }

    const today = getTodayISO();
    if (bookingDate < today) {
      return NextResponse.json(
        { error: "Booking date cannot be in the past." },
        { status: 400 }
      );
    }

    if (!timeSlot) {
      return NextResponse.json(
        { error: "Please choose an available time slot." },
        { status: 400 }
      );
    }

    const offering = await Offering.findById(offeringId).lean();
    if (!offering || !offering.isActive) {
      return NextResponse.json(
        { error: "Selected service or batch is currently unavailable." },
        { status: 404 }
      );
    }

    if (
      offering.availableSlots.length > 0 &&
      !offering.availableSlots.includes(timeSlot)
    ) {
      return NextResponse.json(
        { error: "Selected time slot is not available for this service." },
        { status: 400 }
      );
    }

    const existingConflict = await Booking.findOne({
      offeringId: offering._id,
      bookingDate,
      timeSlot,
      status: { $in: ["pending", "confirmed"] },
    }).lean();

    if (existingConflict) {
      return NextResponse.json(
        {
          error:
            "This time slot is already booked for the selected date. Please pick another slot.",
        },
        { status: 409 }
      );
    }

    const booking = await Booking.create({
      customerName,
      customerPhone,
      offeringId: offering._id,
      offeringTitle: offering.title,
      bookingDate,
      timeSlot,
      notes,
      status: "pending",
      source,
    });

    let config = null;
    try {
      config = await BusinessConfig.findOne().lean();
    } catch (error) {
      console.error("[POST /api/bookings] Failed to load business config:", error);
    }

    return NextResponse.json(
      {
        booking,
        business: config
          ? {
              businessName: config.businessName,
              phone: config.phone,
              address: config.address,
            }
          : null,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const mongoErr = error as { code?: number };
    if (mongoErr?.code === 11000) {
      return NextResponse.json(
        {
          error:
            "This time slot was just reserved by another customer. Please choose another slot.",
        },
        { status: 409 }
      );
    }
    console.error("[POST /api/bookings]", error);
    return NextResponse.json(
      { error: "Unable to complete booking right now." },
      { status: 500 }
    );
  }
}
