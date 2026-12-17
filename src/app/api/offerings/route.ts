import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { Offering } from "@/models/Offering";

export async function GET(request: NextRequest) {
  try {
    await connectDB();
    await ensureSeeded();

    const includeAll = request.nextUrl.searchParams.get("all") === "true";
    const isAdmin = includeAll ? await isAdminAuthenticated() : false;

    const offerings = await Offering.find(isAdmin ? {} : { isActive: true })
      .sort({ createdAt: 1 })
      .lean();

    return NextResponse.json({ offerings });
  } catch (error) {
    console.error("[GET /api/offerings]", error);
    return NextResponse.json(
      { error: "Failed to load offerings." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await connectDB();
    const body = (await request.json()) as Record<string, unknown>;

    const title = typeof body.title === "string" ? body.title.trim() : "";
    const category =
      typeof body.category === "string" ? body.category.trim() : "";
    const priceLabel =
      typeof body.priceLabel === "string" ? body.priceLabel.trim() : "";
    const durationOrBatch =
      typeof body.durationOrBatch === "string"
        ? body.durationOrBatch.trim()
        : "";
    const availableSlots = Array.isArray(body.availableSlots)
      ? body.availableSlots.map((s) => String(s).trim()).filter(Boolean)
      : [];

    if (!title || !category || !priceLabel || !durationOrBatch) {
      return NextResponse.json(
        { error: "Title, category, price label, and duration/batch are required." },
        { status: 400 }
      );
    }

    if (availableSlots.length === 0) {
      return NextResponse.json(
        { error: "Provide at least one available time slot or batch." },
        { status: 400 }
      );
    }

    const offering = await Offering.create({
      title,
      category,
      priceLabel,
      durationOrBatch,
      availableSlots,
      isActive: typeof body.isActive === "boolean" ? body.isActive : true,
    });

    return NextResponse.json({ offering }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/offerings]", error);
    return NextResponse.json(
      { error: "Failed to create offering." },
      { status: 500 }
    );
  }
}
