import { Suspense } from "react";
import { connection } from "next/server";
import { LandingView, type PublicBusinessData } from "@/components/LandingView";
import { connectDB } from "@/lib/db";
import { BUSINESS_PRESETS } from "@/lib/presets";
import { ensureSeeded } from "@/lib/seed";
import { BusinessConfig } from "@/models/BusinessConfig";
import { Offering } from "@/models/Offering";

async function LandingDataLoader() {
  await connection();
  let dbConnected = true;
  let liveData: PublicBusinessData;

  try {
    await connectDB();
    await ensureSeeded();

    const [config, offerings] = await Promise.all([
      BusinessConfig.findOne().lean(),
      Offering.find({ isActive: true }).sort({ createdAt: 1 }).lean(),
    ]);

    if (config) {
      liveData = {
        businessName: config.businessName,
        niche: config.niche,
        phone: config.phone,
        address: config.address,
        workingHours: config.workingHours,
        offerings: offerings.map((item) => ({
          id: String(item._id),
          title: item.title,
          category: item.category,
          priceLabel: item.priceLabel,
          durationOrBatch: item.durationOrBatch,
          availableSlots: item.availableSlots,
        })),
      };
    } else {
      const fallback = BUSINESS_PRESETS.salon;
      liveData = {
        businessName: fallback.businessName,
        niche: fallback.niche,
        phone: fallback.phone,
        address: fallback.address,
        workingHours: fallback.workingHours,
        offerings: fallback.offerings,
      };
    }
  } catch (error) {
    console.warn("[HomePage] Falling back to sample preset:", error);
    dbConnected = false;
    const fallback = BUSINESS_PRESETS.salon;
    liveData = {
      businessName: fallback.businessName,
      niche: fallback.niche,
      phone: fallback.phone,
      address: fallback.address,
      workingHours: fallback.workingHours,
      offerings: fallback.offerings,
    };
  }

  return <LandingView liveData={liveData} dbConnected={dbConnected} />;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
          <div className="h-56 animate-pulse rounded-xl border border-stone-200 bg-white" />
          <div className="mt-8 h-64 animate-pulse rounded-xl border border-stone-200 bg-white" />
        </div>
      }
    >
      <LandingDataLoader />
    </Suspense>
  );
}
