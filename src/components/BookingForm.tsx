"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { normalizeWhatsAppDigits } from "@/lib/presets";
import type { BusinessNiche } from "@/models/BusinessConfig";

export interface BookableOffering {
  id: string;
  title: string;
  category: string;
  priceLabel: string;
  durationOrBatch: string;
  availableSlots: string[];
}

interface BookingFormProps {
  businessName: string;
  niche: BusinessNiche;
  businessPhone: string;
  businessAddress: string;
  workingHours: string;
  offerings: BookableOffering[];
  initialPhone: string;
  initialOfferingId: string;
  dbConnected: boolean;
}

interface CreatedBookingReceipt {
  _id: string;
  customerName: string;
  customerPhone: string;
  offeringTitle: string;
  bookingDate: string;
  timeSlot: string;
  notes: string;
  status: string;
  source: string;
}

function getTodayLocalISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function BookingForm({
  businessName,
  niche,
  businessPhone,
  businessAddress,
  workingHours,
  offerings,
  initialPhone,
  initialOfferingId,
  dbConnected,
}: BookingFormProps) {
  const formId = useId();
  const today = getTodayLocalISO();

  const defaultOffering =
    offerings.find((o) => o.id === initialOfferingId) ?? offerings[0];

  const [selectedOfferingId, setSelectedOfferingId] = useState<string>(
    defaultOffering?.id ?? ""
  );
  const [bookingDate, setBookingDate] = useState<string>(today);
  const [selectedSlot, setSelectedSlot] = useState<string>("");
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [loadedKey, setLoadedKey] = useState<string>("");

  const [customerName, setCustomerName] = useState<string>("");
  const [customerPhone, setCustomerPhone] = useState<string>(initialPhone);
  const [notes, setNotes] = useState<string>("");

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [receipt, setReceipt] = useState<CreatedBookingReceipt | null>(null);

  const selectedOffering = offerings.find((o) => o.id === selectedOfferingId);
  const isInstitute = niche === "institute";
  const currentKey = `${selectedOfferingId}|${bookingDate}`;
  const loadingSlots =
    dbConnected &&
    Boolean(selectedOfferingId && bookingDate) &&
    loadedKey !== currentKey;

  useEffect(() => {
    if (!dbConnected || !selectedOfferingId || !bookingDate) {
      return;
    }

    let cancelled = false;
    const key = `${selectedOfferingId}|${bookingDate}`;

    fetch(
      `/api/bookings?availability=1&offeringId=${encodeURIComponent(
        selectedOfferingId
      )}&bookingDate=${encodeURIComponent(bookingDate)}`
    )
      .then((res) => (res.ok ? res.json() : { bookedSlots: [] }))
      .then((data: { bookedSlots?: string[] }) => {
        if (cancelled) return;
        const taken = Array.isArray(data.bookedSlots) ? data.bookedSlots : [];
        setBookedSlots(taken);
        setSelectedSlot((prev) => (prev && taken.includes(prev) ? "" : prev));
        setLoadedKey(key);
      })
      .catch(() => {
        if (!cancelled) {
          setBookedSlots([]);
          setLoadedKey(key);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [dbConnected, selectedOfferingId, bookingDate]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    if (!dbConnected) {
      setErrorMessage(
        "Database is not configured yet. Set MONGODB_URI in .env.local to save bookings."
      );
      return;
    }

    if (!selectedOfferingId) {
      setErrorMessage("Please select a service or batch.");
      return;
    }
    if (!bookingDate) {
      setErrorMessage("Please select a booking date.");
      return;
    }
    if (!selectedSlot) {
      setErrorMessage("Please choose an available time slot.");
      return;
    }
    if (customerName.trim().length < 2) {
      setErrorMessage("Please enter your full name.");
      document.getElementById(`${formId}-name`)?.focus();
      return;
    }
    if (customerPhone.replace(/\D/g, "").length < 8) {
      setErrorMessage("Please enter a valid phone or WhatsApp number.");
      document.getElementById(`${formId}-phone`)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          offeringId: selectedOfferingId,
          bookingDate,
          timeSlot: selectedSlot,
          notes: notes.trim(),
          source: initialPhone ? "whatsapp" : "web",
        }),
      });

      const payload = (await response.json()) as {
        error?: string;
        booking?: CreatedBookingReceipt;
      };

      if (!response.ok || !payload.booking) {
        setErrorMessage(
          payload.error || "Unable to complete booking. Please try again."
        );
        if (response.status === 409) {
          setBookedSlots((prev) =>
            prev.includes(selectedSlot) ? prev : [...prev, selectedSlot]
          );
          setSelectedSlot("");
        }
        return;
      }

      setReceipt(payload.booking);
    } catch {
      setErrorMessage("Network error while submitting booking. Please retry.");
    } finally {
      setSubmitting(false);
    }
  }

  if (receipt) {
    const refCode = `BK-${receipt._id.slice(-6).toUpperCase()}`;
    const waDigits = normalizeWhatsAppDigits(businessPhone);
    const waConfirmText = `Hi ${businessName}, I just booked *${receipt.offeringTitle}* on *${receipt.bookingDate}* at *${receipt.timeSlot}* (Ref: ${refCode}). Name: ${receipt.customerName}.`;
    const waLink = waDigits
      ? `https://wa.me/${waDigits}?text=${encodeURIComponent(waConfirmText)}`
      : null;

    return (
      <div className="min-h-screen flex flex-col">
        <SiteHeader businessName={businessName} activePath="/book" />

        <main className="flex-1 mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
          <section
            aria-labelledby="receipt-heading"
            className="rounded-xl border border-stone-200/90 bg-white p-6 sm:p-8"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2
                className="mt-0.5 h-6 w-6 shrink-0 text-[#14532D]"
                aria-hidden="true"
              />
              <div>
                <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#14532D]">
                  Booking Request Received
                </p>
                <h1
                  id="receipt-heading"
                  className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900"
                >
                  You are scheduled for {receipt.timeSlot}
                </h1>
                <p className="mt-1 text-sm text-zinc-600">
                  Keep your reference code handy. Our front desk will confirm shortly.
                </p>
              </div>
            </div>

            <dl className="mt-6 grid gap-4 rounded-lg border border-stone-200 bg-[#F8F8F6] p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                  Reference
                </dt>
                <dd className="mt-1 font-mono font-semibold text-zinc-900">
                  {refCode}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                  Status
                </dt>
                <dd className="mt-1">
                  <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 capitalize">
                    {receipt.status}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                  {isInstitute ? "Program / Session" : "Service"}
                </dt>
                <dd className="mt-1 font-medium text-zinc-900">
                  {receipt.offeringTitle}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                  Date & Slot
                </dt>
                <dd className="mt-1 font-mono font-medium text-zinc-900 tabular-nums">
                  {receipt.bookingDate} · {receipt.timeSlot}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                  Customer
                </dt>
                <dd className="mt-1 text-zinc-900">{receipt.customerName}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                  Phone / WhatsApp
                </dt>
                <dd className="mt-1 font-mono text-zinc-900">
                  {receipt.customerPhone}
                </dd>
              </div>
              {receipt.notes && (
                <div className="sm:col-span-2">
                  <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                    Notes
                  </dt>
                  <dd className="mt-1 text-zinc-700">{receipt.notes}</dd>
                </div>
              )}
            </dl>

            <div className="mt-6 space-y-2 border-t border-stone-200 pt-5 text-xs text-zinc-600">
              <p className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
                <span>{businessAddress}</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
                <span className="font-mono">{businessPhone}</span>
              </p>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              {waLink && (
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 flex-1 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#14532D] px-5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[#166534]"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Confirm on WhatsApp</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  setReceipt(null);
                  setSelectedSlot("");
                  setNotes("");
                }}
                className="inline-flex h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-lg border border-stone-300 bg-white px-4 text-sm font-medium text-zinc-800 shadow-xs transition-colors hover:border-stone-400 hover:bg-stone-50"
              >
                Book Another
              </button>
              <Link
                href="/"
                className="inline-flex h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-lg border border-stone-200 bg-stone-50 px-4 text-sm font-medium text-zinc-700 transition-colors hover:bg-stone-100"
              >
                Back to Overview
              </Link>
            </div>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col pb-24 md:pb-12">
      <SiteHeader businessName={businessName} activePath="/book" />

      <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-6 space-y-1.5">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-[#14532D]">
            {businessName}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
            {isInstitute ? "Reserve a Batch or Counseling Slot" : "Book an Appointment"}
          </h1>
          <p className="text-sm text-zinc-600">
            Open {workingHours}. Real-time availability prevents double-booked slots.
          </p>
        </div>

        {!dbConnected && (
          <div
            role="status"
            className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          >
            Connect <code className="font-mono text-xs">MONGODB_URI</code> in{" "}
            <code className="font-mono text-xs">.env.local</code> to submit live bookings.
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          {/* Step 1: Service / Batch Selection */}
          <fieldset className="rounded-xl border border-stone-200/90 bg-white p-5 sm:p-6">
            <legend className="px-1 text-sm font-semibold text-zinc-900">
              1. Select {isInstitute ? "Program or Session" : "Service"}
            </legend>

            <div className="mt-3 grid gap-2.5">
              {offerings.map((item) => {
                const isSelected = item.id === selectedOfferingId;
                return (
                  <label
                    key={item.id}
                    className={`flex min-h-[56px] cursor-pointer items-center justify-between gap-4 rounded-lg border p-3.5 transition-colors ${
                      isSelected
                        ? "border-[#14532D] bg-[#14532D]/[0.04]"
                        : "border-stone-200 bg-white hover:border-stone-300"
                    }`}
                  >
                    <span className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="offeringId"
                        value={item.id}
                        checked={isSelected}
                        onChange={() => {
                          setSelectedOfferingId(item.id);
                          setSelectedSlot("");
                          setErrorMessage("");
                        }}
                        className="mt-1 h-4 w-4 accent-[#14532D]"
                      />
                      <span>
                        <span className="block text-sm font-semibold text-zinc-900">
                          {item.title}
                        </span>
                        <span className="mt-0.5 block text-xs text-zinc-500">
                          {item.category} · {item.durationOrBatch}
                        </span>
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-sm font-semibold text-zinc-900 tabular-nums">
                      {item.priceLabel}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* Step 2: Date & Time Slot */}
          <fieldset className="rounded-xl border border-stone-200/90 bg-white p-5 sm:p-6">
            <legend className="px-1 text-sm font-semibold text-zinc-900">
              2. Pick Date & Time Slot
            </legend>

            <div className="mt-3 space-y-5">
              <div className="max-w-xs">
                <label
                  htmlFor={`${formId}-date`}
                  className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-zinc-800"
                >
                  <Calendar className="h-4 w-4 text-zinc-500" aria-hidden="true" />
                  <span>Preferred Date</span>
                </label>
                <input
                  id={`${formId}-date`}
                  name="bookingDate"
                  type="date"
                  min={today}
                  required
                  value={bookingDate}
                  onChange={(e) => {
                    setBookingDate(e.target.value);
                    setErrorMessage("");
                  }}
                  className="w-full min-h-[44px] rounded-lg border border-stone-300 bg-white px-3 py-2 font-mono text-zinc-900 tabular-nums"
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-sm font-medium text-zinc-800">
                    <Clock className="h-4 w-4 text-zinc-500" aria-hidden="true" />
                    <span>Available Slots</span>
                  </span>
                  {loadingSlots && (
                    <span className="font-mono text-xs text-zinc-500">
                      Checking availability…
                    </span>
                  )}
                </div>

                {selectedOffering && selectedOffering.availableSlots.length > 0 ? (
                  <div
                    className="grid grid-cols-2 gap-2 sm:grid-cols-3"
                    role="group"
                    aria-label="Time slots"
                  >
                    {selectedOffering.availableSlots.map((slot) => {
                      const isBooked = bookedSlots.includes(slot);
                      const isPicked = selectedSlot === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          disabled={isBooked}
                          aria-pressed={isPicked}
                          onClick={() => {
                            setSelectedSlot(slot);
                            setErrorMessage("");
                          }}
                          className={`flex min-h-[46px] flex-col items-center justify-center rounded-lg border px-3 py-2 font-mono text-xs font-medium tabular-nums transition-colors ${
                            isBooked
                              ? "cursor-not-allowed border-stone-200 bg-stone-100 text-zinc-400 line-through"
                              : isPicked
                                ? "border-[#14532D] bg-[#14532D] text-white"
                                : "border-stone-300 bg-white text-zinc-800 hover:border-[#14532D]"
                          }`}
                        >
                          <span>{slot}</span>
                          {isBooked && (
                            <span className="mt-0.5 text-[10px] no-underline text-zinc-400">
                              Booked
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-zinc-500">
                    No slots configured for this offering.
                  </p>
                )}
              </div>
            </div>
          </fieldset>

          {/* Step 3: Contact Details */}
          <fieldset className="rounded-xl border border-stone-200/90 bg-white p-5 sm:p-6">
            <legend className="px-1 text-sm font-semibold text-zinc-900">
              3. Your Contact Details
            </legend>

            <div className="mt-3 space-y-4">
              <div>
                <label
                  htmlFor={`${formId}-name`}
                  className="mb-1.5 block text-sm font-medium text-zinc-800"
                >
                  Full Name <span aria-hidden="true">*</span>
                </label>
                <input
                  id={`${formId}-name`}
                  name="customerName"
                  type="text"
                  required
                  autoComplete="name"
                  placeholder="e.g. Meera Krishnan"
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    setErrorMessage("");
                  }}
                  className="w-full min-h-[46px] rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-zinc-900"
                />
              </div>

              <div>
                <label
                  htmlFor={`${formId}-phone`}
                  className="mb-1.5 block text-sm font-medium text-zinc-800"
                >
                  WhatsApp / Mobile Number <span aria-hidden="true">*</span>
                </label>
                <span
                  id={`${formId}-phone-hint`}
                  className="mb-1.5 block text-xs text-zinc-500"
                >
                  Include country code if outside India (e.g. +91 98470 00000).
                </span>
                <input
                  id={`${formId}-phone`}
                  name="customerPhone"
                  type="tel"
                  inputMode="tel"
                  required
                  autoComplete="tel"
                  aria-describedby={`${formId}-phone-hint`}
                  placeholder="+91 98470 00000"
                  value={customerPhone}
                  onChange={(e) => {
                    setCustomerPhone(e.target.value);
                    setErrorMessage("");
                  }}
                  className="w-full min-h-[46px] rounded-lg border border-stone-300 bg-white px-3.5 py-2 font-mono text-zinc-900"
                />
              </div>

              <div>
                <label
                  htmlFor={`${formId}-notes`}
                  className="mb-1.5 block text-sm font-medium text-zinc-800"
                >
                  Notes (Optional)
                </label>
                <textarea
                  id={`${formId}-notes`}
                  name="notes"
                  rows={2}
                  placeholder={
                    isInstitute
                      ? "Any background or preferred track?"
                      : "Preferred stylist or special request?"
                  }
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-zinc-900"
                />
              </div>
            </div>
          </fieldset>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {errorMessage}
            </div>
          )}

          {/* Desktop inline summary + Mobile sticky action bar */}
          <div className="fixed inset-x-0 bottom-0 z-20 border-t border-stone-200 bg-white/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-sm md:static md:rounded-xl md:border md:p-5">
            <div className="mx-auto flex max-w-3xl items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-zinc-900">
                  {selectedOffering?.title || "Select a service"}
                </p>
                <p className="truncate font-mono text-xs text-zinc-600 tabular-nums">
                  {bookingDate} {selectedSlot ? `· ${selectedSlot}` : "· Pick a slot"}
                  {selectedOffering ? ` · ${selectedOffering.priceLabel}` : ""}
                </p>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-lg bg-[#14532D] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#166534] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Booking…" : "Confirm Booking"}
              </button>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}
