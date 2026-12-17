import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { applyBusinessPreset, ensureSeeded } from "@/lib/seed";
import { BusinessConfig, type BusinessNiche } from "@/models/BusinessConfig";
import { Offering } from "@/models/Offering";

const VALID_NICHES: BusinessNiche[] = ["salon", "parlor", "institute"];

export async function GET(request: NextRequest) {
  try {
    await connectDB();
    await ensureSeeded();

    const includeInactive =
      request.nextUrl.searchParams.get("includeInactive") === "true";
    const isAdmin = includeInactive ? await isAdminAuthenticated() : false;

    const config = await BusinessConfig.findOne().lean();
    const offerings = await Offering.find(isAdmin ? {} : { isActive: true })
      .sort({ createdAt: 1 })
      .lean();

    return NextResponse.json({ config, offerings });
  } catch (error) {
    console.error("[GET /api/config]", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Database error" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await connectDB();
    await ensureSeeded();

    const body = (await request.json()) as Record<string, unknown>;
    const niche = VALID_NICHES.includes(body.niche as BusinessNiche)
      ? (body.niche as BusinessNiche)
      : undefined;

    const rules = Array.isArray(body.autoReplyRules)
      ? body.autoReplyRules
          .map((rule, index) => {
            const r = rule as Record<string, unknown>;
            const keywords = Array.isArray(r.keywords)
              ? r.keywords.map((k) => String(k).trim()).filter(Boolean)
              : [];
            const replyText =
              typeof r.replyText === "string" ? r.replyText.trim() : "";
            return {
              id:
                typeof r.id === "string" && r.id.trim()
                  ? r.id.trim()
                  : `rule-${index + 1}`,
              keywords,
              replyText,
              includeBookingLink: Boolean(r.includeBookingLink),
            };
          })
          .filter((r) => r.keywords.length > 0 && r.replyText.length > 0)
      : undefined;

    const update: Record<string, unknown> = {};
    if (typeof body.businessName === "string" && body.businessName.trim()) {
      update.businessName = body.businessName.trim();
    }
    if (niche) update.niche = niche;
    if (typeof body.phone === "string" && body.phone.trim()) {
      update.phone = body.phone.trim();
    }
    if (typeof body.address === "string" && body.address.trim()) {
      update.address = body.address.trim();
    }
    if (typeof body.workingHours === "string" && body.workingHours.trim()) {
      update.workingHours = body.workingHours.trim();
    }
    if (typeof body.autoReplyEnabled === "boolean") {
      update.autoReplyEnabled = body.autoReplyEnabled;
    }
    if (typeof body.aiReplyEnabled === "boolean") {
      update.aiReplyEnabled = body.aiReplyEnabled;
    }
    if (rules !== undefined) {
      update.autoReplyRules = rules;
    }
    if (typeof body.defaultReplyText === "string" && body.defaultReplyText.trim()) {
      update.defaultReplyText = body.defaultReplyText.trim();
    }
    if (typeof body.bookingBaseUrl === "string" && body.bookingBaseUrl.trim()) {
      update.bookingBaseUrl = body.bookingBaseUrl.trim().replace(/\/+$/, "");
    }

    const updated = await BusinessConfig.findOneAndUpdate({}, update, {
      new: true,
      upsert: true,
    }).lean();

    return NextResponse.json({ config: updated });
  } catch (error) {
    console.error("[PUT /api/config]", error);
    return NextResponse.json(
      { error: "Failed to update business configuration." },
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
      action?: string;
      niche?: BusinessNiche;
    };

    if (
      body.action === "applyPreset" &&
      body.niche &&
      VALID_NICHES.includes(body.niche)
    ) {
      const result = await applyBusinessPreset(body.niche);
      return NextResponse.json(result);
    }

    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  } catch (error) {
    console.error("[POST /api/config]", error);
    return NextResponse.json(
      { error: "Failed to apply business preset." },
      { status: 500 }
    );
  }
}
