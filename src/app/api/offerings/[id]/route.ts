import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Offering } from "@/models/Offering";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid offering ID." }, { status: 400 });
  }

  try {
    await connectDB();
    const body = (await request.json()) as Record<string, unknown>;
    const update: Record<string, unknown> = {};

    if (typeof body.title === "string" && body.title.trim()) {
      update.title = body.title.trim();
    }
    if (typeof body.category === "string" && body.category.trim()) {
      update.category = body.category.trim();
    }
    if (typeof body.priceLabel === "string" && body.priceLabel.trim()) {
      update.priceLabel = body.priceLabel.trim();
    }
    if (typeof body.durationOrBatch === "string" && body.durationOrBatch.trim()) {
      update.durationOrBatch = body.durationOrBatch.trim();
    }
    if (Array.isArray(body.availableSlots)) {
      const slots = body.availableSlots.map((s) => String(s).trim()).filter(Boolean);
      if (slots.length === 0) {
        return NextResponse.json(
          { error: "Provide at least one available time slot or batch." },
          { status: 400 }
        );
      }
      update.availableSlots = slots;
    }
    if (typeof body.isActive === "boolean") {
      update.isActive = body.isActive;
    }

    const updated = await Offering.findByIdAndUpdate(id, update, {
      new: true,
    }).lean();

    if (!updated) {
      return NextResponse.json({ error: "Offering not found." }, { status: 404 });
    }

    return NextResponse.json({ offering: updated });
  } catch (error) {
    console.error("[PATCH /api/offerings/[id]]", error);
    return NextResponse.json(
      { error: "Failed to update offering." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid offering ID." }, { status: 400 });
  }

  try {
    await connectDB();
    const deleted = await Offering.findByIdAndDelete(id).lean();
    if (!deleted) {
      return NextResponse.json({ error: "Offering not found." }, { status: 404 });
    }
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("[DELETE /api/offerings/[id]]", error);
    return NextResponse.json(
      { error: "Failed to delete offering." },
      { status: 500 }
    );
  }
}
