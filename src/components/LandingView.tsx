"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { BUSINESS_PRESETS, normalizeWhatsAppDigits } from "@/lib/presets";
import type { BusinessNiche } from "@/models/BusinessConfig";

export interface PublicOfferingItem {
  id?: string;
  title: string;
  category: string;
  priceLabel: string;
  durationOrBatch: string;
  availableSlots: string[];
}

export interface PublicBusinessData {
  businessName: string;
  niche: BusinessNiche;
  phone: string;
  address: string;
  workingHours: string;
  offerings: PublicOfferingItem[];
}

interface LandingViewProps {
  liveData: PublicBusinessData;
  dbConnected: boolean;
}

const NICHE_LABELS: Record<BusinessNiche, string> = {
  salon: "Hair & Grooming Salon",
  parlor: "Beauty Parlor & Aesthetics",
  institute: "Coaching & Training Institute",
};

export function LandingView({ liveData, dbConnected }: LandingViewProps) {
  const [previewMode, setPreviewMode] = useState<"live" | BusinessNiche>("live");

  const activeData: PublicBusinessData =
    previewMode === "live"
      ? liveData
      : {
          businessName: BUSINESS_PRESETS[previewMode].businessName,
          niche: BUSINESS_PRESETS[previewMode].niche,
          phone: BUSINESS_PRESETS[previewMode].phone,
          address: BUSINESS_PRESETS[previewMode].address,
          workingHours: BUSINESS_PRESETS[previewMode].workingHours,
          offerings: BUSINESS_PRESETS[previewMode].offerings,
        };

  const waDigits = normalizeWhatsAppDigits(activeData.phone);
  const waHref = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
        `Hi ${activeData.businessName}, I would like to inquire about booking a slot.`
      )}`
    : "/book";

  const isInstitute = activeData.niche === "institute";
  const ctaLabel = isInstitute ? "Reserve a Seat" : "Book Appointment";

  // Group offerings by category for clean editorial scanning
  const categories = Array.from(
    new Set(activeData.offerings.map((item) => item.category))
  );

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader businessName={activeData.businessName} activePath="/" />

      <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        {!dbConnected && (
          <div
            role="status"
            className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          >
            Running in local preview mode — configure <code className="font-mono text-xs">MONGODB_URI</code> in{" "}
            <code className="font-mono text-xs">.env.local</code> to enable live bookings, admin updates, and webhook logs.
          </div>
        )}

        {/* Demo Switcher Bar for live client walkthroughs */}
        <section
          aria-label="Client demo preset switcher"
          className="mb-8 flex flex-col gap-3 rounded-lg border border-stone-200/90 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-2.5 text-xs text-zinc-600">
            <span className="inline-block h-2 w-2 rounded-full bg-[#14532D]" aria-hidden="true" />
            <span>
              {previewMode === "live" ? (
                <>
                  Showing <strong className="font-semibold text-zinc-900">Active Business Profile</strong> ({NICHE_LABELS[liveData.niche]})
                </>
              ) : (
                <>
                  Previewing <strong className="font-semibold text-zinc-900">{NICHE_LABELS[previewMode]}</strong> demo sample (apply in Admin to persist)
                </>
              )}
            </span>
          </div>
          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-stone-200 bg-[#F8F8F6] p-1" role="group" aria-label="Switch business preview">
            <button
              type="button"
              onClick={() => setPreviewMode("live")}
              aria-pressed={previewMode === "live"}
              className={`min-h-[32px] whitespace-nowrap rounded-md px-3 text-xs font-medium transition-all ${
                previewMode === "live"
                  ? "bg-white text-zinc-900 shadow-xs border border-stone-200/80"
                  : "text-zinc-600 hover:text-zinc-900"
              }`}
            >
              Live Config
            </button>
            {(["salon", "parlor", "institute"] as BusinessNiche[]).map((niche) => (
              <button
                key={niche}
                type="button"
                onClick={() => setPreviewMode(niche)}
                aria-pressed={previewMode === niche}
                className={`min-h-[32px] whitespace-nowrap rounded-md px-3 text-xs font-medium capitalize transition-all ${
                  previewMode === niche
                    ? "bg-[#14532D] text-white shadow-xs"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                {niche}
              </button>
            ))}
          </div>
        </section>

        {/* Hero / Business Masthead */}
        <section className="rounded-xl border border-stone-200/90 bg-white p-6 sm:p-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
            <div className="min-w-0 flex-1 space-y-3">
              <p className="font-mono text-xs font-medium uppercase tracking-wider text-[#14532D]">
                {NICHE_LABELS[activeData.niche]}
              </p>
              <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 sm:text-4xl">
                {activeData.businessName}
              </h1>
              <p className="max-w-xl text-base text-zinc-600 leading-relaxed">
                {BUSINESS_PRESETS[activeData.niche].tagline}
              </p>
            </div>

            <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row sm:items-center">
              <Link
                href="/book"
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#14532D] px-5 text-sm font-medium tracking-[-0.01em] text-white shadow-xs transition-colors hover:bg-[#166534] active:bg-[#14532D]"
              >
                <span>{ctaLabel}</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-stone-300 bg-white px-4 text-sm font-medium tracking-[-0.01em] text-zinc-800 shadow-xs transition-colors hover:border-stone-400 hover:bg-stone-50"
              >
                <MessageCircle className="h-4 w-4 shrink-0 text-[#14532D]" aria-hidden="true" />
                <span>WhatsApp Desk</span>
              </a>
            </div>
          </div>

          <dl className="mt-8 grid gap-4 border-t border-stone-200 pt-6 text-sm sm:grid-cols-3">
            <div className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" aria-hidden="true" />
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                  Operating Hours
                </dt>
                <dd className="mt-0.5 font-medium text-zinc-900 tabular-nums">
                  {activeData.workingHours}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" aria-hidden="true" />
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                  Location
                </dt>
                <dd className="mt-0.5 font-medium text-zinc-900">
                  {activeData.address}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" aria-hidden="true" />
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                  Direct Desk
                </dt>
                <dd className="mt-0.5">
                  <a
                    href={`tel:${activeData.phone.replace(/\s+/g, "")}`}
                    className="font-mono font-medium text-zinc-900 hover:text-[#14532D]"
                  >
                    {activeData.phone}
                  </a>
                </dd>
              </div>
            </div>
          </dl>
        </section>

        {/* Offerings & Transparent Pricing */}
        <section className="mt-10" aria-labelledby="offerings-heading">
          <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="offerings-heading"
                className="text-xl font-semibold tracking-tight text-zinc-900"
              >
                {isInstitute ? "Courses, Batches & Counseling" : "Services & Pricing"}
              </h2>
              <p className="mt-1 text-sm text-zinc-600">
                Select any {isInstitute ? "program or session" : "service"} to inspect open slots and reserve immediately.
              </p>
            </div>
            <Link
              href="/book"
              className="text-sm font-medium text-[#14532D] hover:underline"
            >
              View full booking calendar →
            </Link>
          </div>

          <div className="space-y-6">
            {categories.map((category) => {
              const items = activeData.offerings.filter(
                (item) => item.category === category
              );
              return (
                <div
                  key={category}
                  className="overflow-hidden rounded-xl border border-stone-200/90 bg-white"
                >
                  <div className="border-b border-stone-200 bg-stone-50/70 px-5 py-2.5">
                    <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-zinc-600">
                      {category}
                    </h3>
                  </div>

                  <ul className="divide-y divide-stone-200/80">
                    {items.map((item) => {
                      const bookHref =
                        previewMode === "live" && item.id
                          ? `/book?offering=${encodeURIComponent(item.id)}`
                          : "/book";
                      return (
                        <li
                          key={item.id ?? item.title}
                          className="flex flex-col gap-4 p-5 transition-colors hover:bg-stone-50/60 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                              <span className="text-base font-semibold text-zinc-900">
                                {item.title}
                              </span>
                              <span className="font-mono text-xs text-zinc-500 tabular-nums">
                                {item.durationOrBatch}
                              </span>
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                              {item.availableSlots.slice(0, 5).map((slot) => (
                                <span
                                  key={slot}
                                  className="rounded border border-stone-200 bg-[#F8F8F6] px-2 py-0.5 font-mono text-[11px] text-zinc-700 tabular-nums"
                                >
                                  {slot}
                                </span>
                              ))}
                              {item.availableSlots.length > 5 && (
                                <span className="px-1.5 py-0.5 font-mono text-[11px] text-zinc-500">
                                  +{item.availableSlots.length - 5} more
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-4 sm:justify-end">
                            <span className="font-mono text-sm font-semibold text-zinc-900 tabular-nums">
                              {item.priceLabel}
                            </span>
                            <Link
                              href={bookHref}
                              className="inline-flex h-10 shrink-0 items-center justify-center whitespace-nowrap rounded-lg border border-stone-300 bg-white px-4 text-sm font-medium text-zinc-800 shadow-xs transition-colors hover:border-[#14532D] hover:bg-[#14532D]/[0.04] hover:text-[#14532D]"
                            >
                              Book
                            </Link>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-stone-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-6 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            {activeData.businessName} · Online Booking & WhatsApp Concierge
          </p>
          <div className="flex items-center gap-4">
            <Link href="/book" className="hover:text-zinc-900">
              Book Slot
            </Link>
            <Link href="/admin" className="hover:text-zinc-900">
              Admin Panel
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
