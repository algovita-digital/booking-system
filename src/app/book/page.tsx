import { Suspense } from "react";
import { connection } from "next/server";
import { BookingForm, type BookableOffering } from "@/components/BookingForm";
import { connectDB } from "@/lib/db";
import { BUSINESS_PRESETS } from "@/lib/presets";
import { ensureSeeded } from "@/lib/seed";
import { BusinessConfig, type BusinessNiche } from "@/models/BusinessConfig";
import { Offering } from "@/models/Offering";

async function BookingPageLoader({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await connection();
  const params = await searchParams;
  const initialPhone =
    typeof params.phone === "string" ? params.phone : "";
  const initialOfferingId =
    typeof params.offering === "string" ? params.offering : "";

  let dbConnected = true;
  let businessName = BUSINESS_PRESETS.salon.businessName;
  let niche: BusinessNiche = BUSINESS_PRESETS.salon.niche;
  let businessPhone = BUSINESS_PRESETS.salon.phone;
  let businessAddress = BUSINESS_PRESETS.salon.address;
  let workingHours = BUSINESS_PRESETS.salon.workingHours;
  let offerings: BookableOffering[] = [];

  try {
    await connectDB();
    await ensureSeeded();

    const [config, activeOfferings] = await Promise.all([
      BusinessConfig.findOne().lean(),
      Offering.find({ isActive: true }).sort({ createdAt: 1 }).lean(),
    ]);

    if (config) {
      businessName = config.businessName;
      niche = config.niche;
      businessPhone = config.phone;
      businessAddress = config.address;
      workingHours = config.workingHours;
    }

    offerings = activeOfferings.map((item) => ({
      id: String(item._id),
      title: item.title,
      category: item.category,
      priceLabel: item.priceLabel,
      durationOrBatch: item.durationOrBatch,
      availableSlots: item.availableSlots,
    }));
  } catch (error) {
    console.warn("[BookPage] Database unavailable:", error);
    dbConnected = false;
    offerings = BUSINESS_PRESETS.salon.offerings.map((item, idx) => ({
      id: `preview-${idx}`,
      title: item.title,
      category: item.category,
      priceLabel: item.priceLabel,
      durationOrBatch: item.durationOrBatch,
      availableSlots: item.availableSlots,
    }));
  }

  return (
    <BookingForm
      businessName={businessName}
      niche={niche}
      businessPhone={businessPhone}
      businessAddress={businessAddress}
      workingHours={workingHours}
      offerings={offerings}
      initialPhone={initialPhone}
      initialOfferingId={initialOfferingId}
      dbConnected={dbConnected}
    />
  );
}

export default function BookPage(props: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
          <div className="h-14 w-64 animate-pulse rounded-lg bg-stone-200" />
          <div className="mt-6 h-80 animate-pulse rounded-xl border border-stone-200 bg-white" />
        </div>
      }
    >
      <BookingPageLoader searchParams={props.searchParams} />
    </Suspense>
  );
}
