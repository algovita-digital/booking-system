import { connectDB } from "@/lib/db";
import { BUSINESS_PRESETS } from "@/lib/presets";
import { Booking } from "@/models/Booking";
import { BusinessConfig, type BusinessNiche } from "@/models/BusinessConfig";
import { MessageLog } from "@/models/MessageLog";
import { Offering } from "@/models/Offering";

let seedPromise: Promise<void> | null = null;

function formatLocalISODate(offsetDays = 0): string {
  const date = new Date(Date.now() + offsetDays * 86_400_000);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export async function ensureSeeded(): Promise<void> {
  if (seedPromise) {
    return seedPromise;
  }

  seedPromise = (async () => {
    await connectDB();

    const configCount = await BusinessConfig.countDocuments();
    const offeringCount = await Offering.countDocuments();
    const preset = BUSINESS_PRESETS.salon;

    if (configCount === 0) {
      await BusinessConfig.create({
        businessName: preset.businessName,
        niche: preset.niche,
        phone: preset.phone,
        address: preset.address,
        workingHours: preset.workingHours,
        autoReplyEnabled: true,
        aiReplyEnabled: true,
        autoReplyRules: preset.autoReplyRules,
        defaultReplyText: preset.defaultReplyText,
        bookingBaseUrl: process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000",
      });
    }

    let createdOfferings: Array<{ _id: unknown; title: string; availableSlots: string[] }> = [];
    if (offeringCount === 0) {
      createdOfferings = await Offering.insertMany(preset.offerings);
    }

    const bookingCount = await Booking.countDocuments();
    if (bookingCount === 0 && createdOfferings.length > 0) {
      const today = formatLocalISODate(0);
      const tomorrow = formatLocalISODate(1);
      const first = createdOfferings[0];
      const second = createdOfferings[1] ?? createdOfferings[0];

      await Booking.insertMany([
        {
          customerName: "Aarav Menon",
          customerPhone: "+919847112233",
          offeringId: first._id,
          offeringTitle: first.title,
          bookingDate: today,
          timeSlot: first.availableSlots[0] ?? "10:00 AM",
          notes: "Prefer senior stylist",
          status: "confirmed",
          source: "whatsapp",
        },
        {
          customerName: "Diya Nair",
          customerPhone: "+919895445566",
          offeringId: second._id,
          offeringTitle: second.title,
          bookingDate: today,
          timeSlot: second.availableSlots[1] ?? "12:00 PM",
          notes: "",
          status: "pending",
          source: "web",
        },
        {
          customerName: "Rohan Varma",
          customerPhone: "+919744889900",
          offeringId: first._id,
          offeringTitle: first.title,
          bookingDate: tomorrow,
          timeSlot: first.availableSlots[2] ?? "01:00 PM",
          notes: "First visit",
          status: "confirmed",
          source: "web",
        },
      ]);
    }

    const logCount = await MessageLog.countDocuments();
    if (logCount === 0) {
      await MessageLog.insertMany([
        {
          whatsappMessageId: "seed-msg-inbound-1",
          senderPhone: "919847112233",
          direction: "inbound",
          messageBody: "Hi, haircut rate ethra aanu? Available slots today?",
          matchedRule: "rule",
        },
        {
          senderPhone: "919847112233",
          direction: "outbound",
          messageBody: `${preset.autoReplyRules[0].replyText}\n\nBook here: http://localhost:3000/book?phone=919847112233`,
          matchedRule: "rule",
        },
      ]);
    }
  })().finally(() => {
    seedPromise = null;
  });

  return seedPromise;
}

export async function applyBusinessPreset(niche: BusinessNiche) {
  await connectDB();
  const preset = BUSINESS_PRESETS[niche];

  const existing = await BusinessConfig.findOne();
  const bookingBaseUrl =
    existing?.bookingBaseUrl || process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

  const updatedConfig = await BusinessConfig.findOneAndUpdate(
    {},
    {
      businessName: preset.businessName,
      niche: preset.niche,
      phone: preset.phone,
      address: preset.address,
      workingHours: preset.workingHours,
      autoReplyEnabled: existing?.autoReplyEnabled ?? true,
      aiReplyEnabled: existing?.aiReplyEnabled ?? true,
      autoReplyRules: preset.autoReplyRules,
      defaultReplyText: preset.defaultReplyText,
      bookingBaseUrl,
    },
    { upsert: true, new: true }
  ).lean();

  await Offering.deleteMany({});
  const insertedOfferings = await Offering.insertMany(preset.offerings);

  return {
    config: updatedConfig,
    offerings: insertedOfferings,
  };
}
