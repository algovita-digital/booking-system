import { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import {
  AdminDashboard,
  type AdminBookingItem,
  type AdminConfigData,
  type AdminMessageLogItem,
  type AdminMetrics,
  type AdminOfferingItem,
} from "@/components/AdminDashboard";
import { AdminLogin } from "@/components/AdminLogin";
import { SiteHeader } from "@/components/SiteHeader";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { BUSINESS_PRESETS } from "@/lib/presets";
import { ensureSeeded } from "@/lib/seed";
import { Booking } from "@/models/Booking";
import { BusinessConfig } from "@/models/BusinessConfig";
import { MessageLog } from "@/models/MessageLog";
import { Offering } from "@/models/Offering";

async function getTodayISO(): Promise<string> {
  await connection();
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

async function loadAdminData() {
  try {
    await connectDB();
    await ensureSeeded();

    const todayDate = await getTodayISO();
    const [
      configDoc,
      offeringDocs,
      bookingDocs,
      logDocs,
      todayBookingsCount,
      confirmedBookingsCount,
      pendingBookingsCount,
      inboundWhatsAppCount,
    ] = await Promise.all([
      BusinessConfig.findOne().lean(),
      Offering.find({}).sort({ createdAt: 1 }).lean(),
      Booking.find({}).sort({ bookingDate: 1, createdAt: -1 }).limit(200).lean(),
      MessageLog.find({}).sort({ createdAt: -1 }).limit(50).lean(),
      Booking.countDocuments({
        bookingDate: todayDate,
        status: { $ne: "cancelled" },
      }),
      Booking.countDocuments({ status: "confirmed" }),
      Booking.countDocuments({ status: "pending" }),
      MessageLog.countDocuments({ direction: "inbound" }),
    ]);

    const fallback = BUSINESS_PRESETS.salon;
    const initialConfig: AdminConfigData = configDoc
      ? {
          businessName: configDoc.businessName,
          niche: configDoc.niche,
          phone: configDoc.phone,
          address: configDoc.address,
          workingHours: configDoc.workingHours,
          autoReplyEnabled: configDoc.autoReplyEnabled,
          aiReplyEnabled: configDoc.aiReplyEnabled,
          autoReplyRules: configDoc.autoReplyRules ?? [],
          defaultReplyText: configDoc.defaultReplyText,
          bookingBaseUrl: configDoc.bookingBaseUrl,
        }
      : {
          businessName: fallback.businessName,
          niche: fallback.niche,
          phone: fallback.phone,
          address: fallback.address,
          workingHours: fallback.workingHours,
          autoReplyEnabled: true,
          aiReplyEnabled: true,
          autoReplyRules: fallback.autoReplyRules,
          defaultReplyText: fallback.defaultReplyText,
          bookingBaseUrl: process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000",
        };

    const initialOfferings: AdminOfferingItem[] = offeringDocs.map((o) => ({
      _id: String(o._id),
      title: o.title,
      category: o.category,
      priceLabel: o.priceLabel,
      durationOrBatch: o.durationOrBatch,
      availableSlots: o.availableSlots,
      isActive: o.isActive,
    }));

    const initialBookings: AdminBookingItem[] = bookingDocs.map((b) => ({
      _id: String(b._id),
      customerName: b.customerName,
      customerPhone: b.customerPhone,
      offeringId: String(b.offeringId),
      offeringTitle: b.offeringTitle,
      bookingDate: b.bookingDate,
      timeSlot: b.timeSlot,
      notes: b.notes ?? "",
      status: b.status,
      source: b.source,
      createdAt: new Date(b.createdAt).toISOString(),
    }));

    const initialLogs: AdminMessageLogItem[] = logDocs.map((l) => ({
      _id: String(l._id),
      whatsappMessageId: l.whatsappMessageId ?? undefined,
      senderPhone: l.senderPhone,
      direction: l.direction,
      messageBody: l.messageBody,
      matchedRule: l.matchedRule ?? undefined,
      deliveryStatus: l.deliveryStatus ?? undefined,
      deliveryError: l.deliveryError ?? undefined,
      createdAt: new Date(l.createdAt).toISOString(),
    }));

    const initialMetrics: AdminMetrics = {
      todayBookingsCount,
      confirmedBookingsCount,
      pendingBookingsCount,
      inboundWhatsAppCount,
    };

    return {
      ok: true as const,
      initialConfig,
      initialOfferings,
      initialBookings,
      initialLogs,
      initialMetrics,
      todayDate,
    };
  } catch (error) {
    return {
      ok: false as const,
      errorMessage:
        error instanceof Error ? error.message : "Could not connect to MongoDB.",
    };
  }
}

async function AdminPageLoader() {
  await connection();
  const cookieStore = await cookies();
  const authenticated = verifyAdminSessionToken(
    cookieStore.get(ADMIN_COOKIE_NAME)?.value
  );
  const passcodeConfigured = Boolean(process.env.ADMIN_PASSCODE);

  if (!authenticated) {
    return (
      <AdminLogin
        businessName={BUSINESS_PRESETS.salon.businessName}
        passcodeConfigured={passcodeConfigured}
      />
    );
  }

  const result = await loadAdminData();

  if (!result.ok) {
    return (
      <div className="min-h-screen flex flex-col">
        <SiteHeader businessName="Admin Console" activePath="/admin" />
        <main className="mx-auto max-w-2xl px-4 py-12">
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-900">
            <h1 className="text-base font-semibold">Database Connection Required</h1>
            <p className="mt-2">{result.errorMessage}</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <AdminDashboard
      initialConfig={result.initialConfig}
      initialOfferings={result.initialOfferings}
      initialBookings={result.initialBookings}
      initialLogs={result.initialLogs}
      initialMetrics={result.initialMetrics}
      todayDate={result.todayDate}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
          <div className="h-12 w-56 animate-pulse rounded-lg bg-stone-200" />
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="h-24 animate-pulse rounded-xl border border-stone-200 bg-white" />
            <div className="h-24 animate-pulse rounded-xl border border-stone-200 bg-white" />
            <div className="h-24 animate-pulse rounded-xl border border-stone-200 bg-white" />
            <div className="h-24 animate-pulse rounded-xl border border-stone-200 bg-white" />
          </div>
        </div>
      }
    >
      <AdminPageLoader />
    </Suspense>
  );
}
