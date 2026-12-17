"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  LogOut,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { buildWhatsAppBookingLink } from "@/lib/sendBookingWhatsApp";
import type { BookingStatus } from "@/models/Booking";
import type { AutoReplyRule, BusinessNiche } from "@/models/BusinessConfig";
import type { MatchedRuleType, MessageDirection } from "@/models/MessageLog";

export interface AdminBookingItem {
  _id: string;
  customerName: string;
  customerPhone: string;
  offeringId: string;
  offeringTitle: string;
  bookingDate: string;
  timeSlot: string;
  notes: string;
  status: BookingStatus;
  source: "web" | "whatsapp";
  createdAt: string;
}

export interface AdminOfferingItem {
  _id: string;
  title: string;
  category: string;
  priceLabel: string;
  durationOrBatch: string;
  availableSlots: string[];
  isActive: boolean;
}

export interface AdminConfigData {
  businessName: string;
  niche: BusinessNiche;
  phone: string;
  address: string;
  workingHours: string;
  autoReplyEnabled: boolean;
  aiReplyEnabled: boolean;
  autoReplyRules: AutoReplyRule[];
  defaultReplyText: string;
  bookingBaseUrl: string;
}

export interface AdminMessageLogItem {
  _id: string;
  whatsappMessageId?: string;
  senderPhone: string;
  direction: MessageDirection;
  messageBody: string;
  matchedRule?: MatchedRuleType;
  deliveryStatus?: "pending" | "sent" | "failed" | "demo" | "disabled";
  deliveryError?: string;
  createdAt: string;
}

export interface AdminMetrics {
  todayBookingsCount: number;
  confirmedBookingsCount: number;
  pendingBookingsCount: number;
  inboundWhatsAppCount: number;
}

interface AdminDashboardProps {
  initialConfig: AdminConfigData;
  initialOfferings: AdminOfferingItem[];
  initialBookings: AdminBookingItem[];
  initialLogs: AdminMessageLogItem[];
  initialMetrics: AdminMetrics;
  todayDate: string;
}

type AdminTab = "bookings" | "offerings" | "whatsapp" | "logs";

const STATUS_BADGE_STYLES: Record<BookingStatus, string> = {
  pending: "border-amber-200 bg-amber-50 text-amber-800",
  confirmed: "border-emerald-200 bg-emerald-50 text-[#14532D]",
  completed: "border-stone-200 bg-stone-100 text-zinc-700",
  cancelled: "border-rose-200 bg-rose-50 text-rose-800",
};

const RULE_BADGE_STYLES: Record<MatchedRuleType, string> = {
  rule: "border-emerald-200 bg-emerald-50 text-[#14532D]",
  ai: "border-stone-300 bg-stone-100 text-zinc-800",
  fallback: "border-amber-200 bg-amber-50 text-amber-800",
};

export function AdminDashboard({
  initialConfig,
  initialOfferings,
  initialBookings,
  initialLogs,
  initialMetrics,
  todayDate,
}: AdminDashboardProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>("bookings");
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Core state
  const [config, setConfig] = useState<AdminConfigData>(initialConfig);
  const [offerings, setOfferings] = useState<AdminOfferingItem[]>(initialOfferings);
  const [bookings, setBookings] = useState<AdminBookingItem[]>(initialBookings);
  const [logs, setLogs] = useState<AdminMessageLogItem[]>(initialLogs);
  const [metrics, setMetrics] = useState<AdminMetrics>(initialMetrics);

  // Bookings filters
  const [bookingRange, setBookingRange] = useState<"today" | "upcoming" | "all">("all");
  const [bookingStatusFilter, setBookingStatusFilter] = useState<"all" | BookingStatus>("all");
  const [updatingBookingId, setUpdatingBookingId] = useState<string | null>(null);

  // Offerings create/edit
  const [newOffering, setNewOffering] = useState({
    title: "",
    category: "",
    priceLabel: "",
    durationOrBatch: "",
    slotsText: "10:00 AM, 12:00 PM, 03:00 PM, 05:30 PM",
  });
  const [editingOfferingId, setEditingOfferingId] = useState<string | null>(null);
  const [editOfferingDraft, setEditOfferingDraft] = useState({
    title: "",
    category: "",
    priceLabel: "",
    durationOrBatch: "",
    slotsText: "",
  });
  const [savingOffering, setSavingOffering] = useState(false);

  // Config / WhatsApp rules save state
  const [savingConfig, setSavingConfig] = useState(false);
  const [applyingPreset, setApplyingPreset] = useState<BusinessNiche | null>(null);

  // Simulator state
  const [simPhone, setSimPhone] = useState("919847000111");
  const [simMessage, setSimMessage] = useState("");
  const [simRunning, setSimRunning] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  function notify(type: "ok" | "err", text: string) {
    setToast({ type, text });
  }

  async function refreshAllData() {
    setRefreshing(true);
    try {
      const [cfgRes, bkRes, logRes] = await Promise.all([
        fetch("/api/config?includeInactive=true"),
        fetch("/api/bookings?range=all&status=all"),
        fetch("/api/logs"),
      ]);
      if (cfgRes.ok) {
        const data = (await cfgRes.json()) as {
          config?: AdminConfigData;
          offerings?: AdminOfferingItem[];
        };
        if (data.config) setConfig(data.config);
        if (data.offerings) setOfferings(data.offerings);
      }
      if (bkRes.ok) {
        const data = (await bkRes.json()) as { bookings?: AdminBookingItem[] };
        if (data.bookings) setBookings(data.bookings);
      }
      if (logRes.ok) {
        const data = (await logRes.json()) as {
          logs?: AdminMessageLogItem[];
          metrics?: AdminMetrics;
        };
        if (data.logs) setLogs(data.logs);
        if (data.metrics) setMetrics(data.metrics);
      }
    } finally {
      setRefreshing(false);
    }
  }

  async function handleSignOut() {
    await fetch("/api/admin/auth", { method: "DELETE" });
    router.refresh();
  }

  // Bookings filtering & status update
  const filteredBookings = bookings.filter((b) => {
    if (bookingRange === "today" && b.bookingDate !== todayDate) return false;
    if (bookingRange === "upcoming" && b.bookingDate < todayDate) return false;
    if (bookingStatusFilter !== "all" && b.status !== bookingStatusFilter) {
      return false;
    }
    return true;
  });

  async function handleBookingStatus(id: string, status: BookingStatus) {
    setUpdatingBookingId(id);
    setToast(null);
    try {
      const res = await fetch(`/api/bookings/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = (await res.json()) as {
        booking?: AdminBookingItem;
        error?: string;
      };
      if (!res.ok || !data.booking) {
        notify("err", data.error || "Could not update booking.");
        return;
      }
      setBookings((prev) =>
        prev.map((item) => (item._id === id ? data.booking! : item))
      );
      const logRes = await fetch("/api/logs");
      if (logRes.ok) {
        const logData = (await logRes.json()) as { metrics?: AdminMetrics };
        if (logData.metrics) setMetrics(logData.metrics);
      }
      notify("ok", `Booking marked as ${status}.`);
    } catch {
      notify("err", "Network error updating booking.");
    } finally {
      setUpdatingBookingId(null);
    }
  }

  // Offerings CRUD
  async function handleCreateOffering(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setToast(null);
    const availableSlots = newOffering.slotsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (
      !newOffering.title.trim() ||
      !newOffering.category.trim() ||
      !newOffering.priceLabel.trim() ||
      !newOffering.durationOrBatch.trim()
    ) {
      notify("err", "Fill in title, category, price, and duration/batch.");
      return;
    }
    if (availableSlots.length === 0) {
      notify("err", "Add at least one comma-separated slot.");
      return;
    }

    setSavingOffering(true);
    try {
      const res = await fetch("/api/offerings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newOffering.title.trim(),
          category: newOffering.category.trim(),
          priceLabel: newOffering.priceLabel.trim(),
          durationOrBatch: newOffering.durationOrBatch.trim(),
          availableSlots,
          isActive: true,
        }),
      });
      const data = (await res.json()) as {
        offering?: AdminOfferingItem;
        error?: string;
      };
      if (!res.ok || !data.offering) {
        notify("err", data.error || "Failed to add offering.");
        return;
      }
      setOfferings((prev) => [...prev, data.offering!]);
      setNewOffering({
        title: "",
        category: "",
        priceLabel: "",
        durationOrBatch: "",
        slotsText: "10:00 AM, 12:00 PM, 03:00 PM, 05:30 PM",
      });
      notify("ok", "Offering added.");
    } catch {
      notify("err", "Network error creating offering.");
    } finally {
      setSavingOffering(false);
    }
  }

  async function handleToggleOfferingActive(item: AdminOfferingItem) {
    try {
      const res = await fetch(`/api/offerings/${item._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      const data = (await res.json()) as { offering?: AdminOfferingItem };
      if (res.ok && data.offering) {
        setOfferings((prev) =>
          prev.map((o) => (o._id === item._id ? data.offering! : o))
        );
        notify(
          "ok",
          `${data.offering.title} is now ${
            data.offering.isActive ? "active" : "hidden"
          }.`
        );
      }
    } catch {
      notify("err", "Failed to toggle offering visibility.");
    }
  }

  function startEditOffering(item: AdminOfferingItem) {
    setEditingOfferingId(item._id);
    setEditOfferingDraft({
      title: item.title,
      category: item.category,
      priceLabel: item.priceLabel,
      durationOrBatch: item.durationOrBatch,
      slotsText: item.availableSlots.join(", "),
    });
  }

  async function handleSaveOfferingEdit(id: string) {
    const availableSlots = editOfferingDraft.slotsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (availableSlots.length === 0) {
      notify("err", "Provide at least one time slot.");
      return;
    }

    setSavingOffering(true);
    try {
      const res = await fetch(`/api/offerings/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editOfferingDraft.title.trim(),
          category: editOfferingDraft.category.trim(),
          priceLabel: editOfferingDraft.priceLabel.trim(),
          durationOrBatch: editOfferingDraft.durationOrBatch.trim(),
          availableSlots,
        }),
      });
      const data = (await res.json()) as {
        offering?: AdminOfferingItem;
        error?: string;
      };
      if (!res.ok || !data.offering) {
        notify("err", data.error || "Failed to save offering.");
        return;
      }
      setOfferings((prev) =>
        prev.map((o) => (o._id === id ? data.offering! : o))
      );
      setEditingOfferingId(null);
      notify("ok", "Offering updated.");
    } catch {
      notify("err", "Network error saving offering.");
    } finally {
      setSavingOffering(false);
    }
  }

  async function handleDeleteOffering(id: string) {
    try {
      const res = await fetch(`/api/offerings/${id}`, { method: "DELETE" });
      if (res.ok) {
        setOfferings((prev) => prev.filter((o) => o._id !== id));
        notify("ok", "Offering removed.");
      }
    } catch {
      notify("err", "Failed to remove offering.");
    }
  }

  // Config & WhatsApp rules
  async function handleSaveConfig(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSavingConfig(true);
    setToast(null);
    try {
      const res = await fetch("/api/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = (await res.json()) as {
        config?: AdminConfigData;
        error?: string;
      };
      if (!res.ok || !data.config) {
        notify("err", data.error || "Failed to save settings.");
        return;
      }
      setConfig(data.config);
      notify("ok", "Business profile and WhatsApp rules saved.");
    } catch {
      notify("err", "Network error saving settings.");
    } finally {
      setSavingConfig(false);
    }
  }

  async function handleApplyPreset(niche: BusinessNiche) {
    setApplyingPreset(niche);
    setToast(null);
    try {
      const res = await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "applyPreset", niche }),
      });
      const data = (await res.json()) as {
        config?: AdminConfigData;
        offerings?: AdminOfferingItem[];
        error?: string;
      };
      if (!res.ok || !data.config) {
        notify("err", data.error || "Failed to apply preset.");
        return;
      }
      setConfig(data.config);
      if (data.offerings) setOfferings(data.offerings);
      notify("ok", `Switched live business profile to ${niche} preset.`);
    } catch {
      notify("err", "Network error applying preset.");
    } finally {
      setApplyingPreset(null);
    }
  }

  function addRule() {
    setConfig((prev) => ({
      ...prev,
      autoReplyRules: [
        ...prev.autoReplyRules,
        {
          id: `rule-${Date.now()}`,
          keywords: ["new"],
          replyText: "",
          includeBookingLink: true,
        },
      ],
    }));
  }

  function updateRule(index: number, patch: Partial<AutoReplyRule>) {
    setConfig((prev) => ({
      ...prev,
      autoReplyRules: prev.autoReplyRules.map((rule, i) =>
        i === index ? { ...rule, ...patch } : rule
      ),
    }));
  }

  function removeRule(index: number) {
    setConfig((prev) => ({
      ...prev,
      autoReplyRules: prev.autoReplyRules.filter((_, i) => i !== index),
    }));
  }

  async function handleSimulateInbound(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!simMessage.trim()) return;
    setSimRunning(true);
    setToast(null);
    try {
      const res = await fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderPhone: simPhone.trim() || "919847000111",
          messageBody: simMessage.trim(),
        }),
      });
      const data = (await res.json()) as {
        result?: { matchedRule?: string; status?: string };
        error?: string;
      };
      if (!res.ok) {
        notify("err", data.error || "Simulation failed.");
        return;
      }
      setSimMessage("");
      await refreshAllData();
      notify(
        "ok",
        `Simulated reply generated via ${data.result?.matchedRule ?? data.result?.status}.`
      );
    } catch {
      notify("err", "Failed to run simulator.");
    } finally {
      setSimRunning(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader businessName={config.businessName} activePath="/admin" />

      <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Top bar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
              Operations Console
            </h1>
            <p className="text-sm text-zinc-600">
              {config.businessName} · Manage appointments, services, and WhatsApp concierge
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={refreshAllData}
              disabled={refreshing}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 text-sm font-medium text-zinc-800 hover:bg-stone-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 text-sm font-medium text-zinc-700 hover:bg-stone-50"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </div>

        {/* Overview Metrics */}
        <section
          aria-label="Overview metrics"
          className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4"
        >
          <div className="rounded-xl border border-stone-200/90 bg-white p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              Today&apos;s Bookings
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-zinc-900 tabular-nums">
              {metrics.todayBookingsCount}
            </p>
          </div>
          <div className="rounded-xl border border-stone-200/90 bg-white p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              Confirmed
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-[#14532D] tabular-nums">
              {metrics.confirmedBookingsCount}
            </p>
          </div>
          <div className="rounded-xl border border-stone-200/90 bg-white p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              Pending Action
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-amber-700 tabular-nums">
              {metrics.pendingBookingsCount}
            </p>
          </div>
          <div className="rounded-xl border border-stone-200/90 bg-white p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              WA Inquiries
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-zinc-900 tabular-nums">
              {metrics.inboundWhatsAppCount}
            </p>
          </div>
        </section>

        {/* Status Toast */}
        {toast && (
          <div
            role="status"
            className={`mt-4 flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-sm ${
              toast.type === "ok"
                ? "border-emerald-200 bg-emerald-50 text-[#14532D]"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="inline-flex h-8 w-8 items-center justify-center rounded hover:bg-black/5"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Single-row scrollable Tablist */}
        <div
          role="tablist"
          aria-label="Admin sections"
          className="mt-6 flex overflow-x-auto border-b border-stone-200"
        >
          {(
            [
              { id: "bookings", label: `Bookings (${bookings.length})` },
              { id: "offerings", label: `Offerings (${offerings.length})` },
              { id: "whatsapp", label: "WhatsApp Auto-Reply" },
              { id: "logs", label: `Message Logs (${logs.length})` },
            ] as Array<{ id: AdminTab; label: string }>
          ).map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`tab-${tab.id}`}
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={`relative shrink-0 min-h-[46px] px-4 text-sm font-medium transition-colors ${
                  selected
                    ? "text-[#14532D] after:absolute after:inset-x-0 after:bottom-0 after:border-b-2 after:border-[#14532D]"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: BOOKINGS */}
        <section
          role="tabpanel"
          aria-labelledby="tab-bookings"
          hidden={activeTab !== "bookings"}
          className="mt-6 space-y-4"
        >
          <div className="flex flex-col gap-3 rounded-xl border border-stone-200/90 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Date range">
              {(["today", "upcoming", "all"] as const).map((range) => (
                <button
                  key={range}
                  type="button"
                  onClick={() => setBookingRange(range)}
                  aria-pressed={bookingRange === range}
                  className={`min-h-[40px] rounded-md px-3 text-xs font-medium capitalize ${
                    bookingRange === range
                      ? "bg-zinc-900 text-white"
                      : "bg-stone-100 text-zinc-700 hover:bg-stone-200"
                  }`}
                >
                  {range}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Status filter">
              {(["all", "pending", "confirmed", "completed", "cancelled"] as const).map(
                (status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setBookingStatusFilter(status)}
                    aria-pressed={bookingStatusFilter === status}
                    className={`min-h-[40px] rounded-md border px-3 text-xs font-medium capitalize ${
                      bookingStatusFilter === status
                        ? "border-[#14532D] bg-[#14532D] text-white"
                        : "border-stone-200 bg-white text-zinc-700 hover:bg-stone-50"
                    }`}
                  >
                    {status}
                  </button>
                )
              )}
            </div>
          </div>

          {filteredBookings.length === 0 ? (
            <div className="rounded-xl border border-stone-200/90 bg-white p-8 text-center text-sm text-zinc-500">
              No bookings match the selected filters.
            </div>
          ) : (
            <ul className="space-y-3">
              {filteredBookings.map((booking) => {
                const refCode = `BK-${booking._id.slice(-6).toUpperCase()}`;
                const whatsappLink = buildWhatsAppBookingLink({
                  phone: booking.customerPhone,
                  customerName: booking.customerName,
                  offeringTitle: booking.offeringTitle,
                  bookingDate: booking.bookingDate,
                  timeSlot: booking.timeSlot,
                  bookingId: refCode,
                  status: booking.status,
                });
                const busy = updatingBookingId === booking._id;

                return (
                  <li
                    key={booking._id}
                    className="rounded-xl border border-stone-200/90 bg-white p-4 sm:p-5"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-base font-semibold text-zinc-900">
                            {booking.customerName}
                          </span>
                          <span className="font-mono text-xs text-zinc-500">
                            {refCode}
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${
                              STATUS_BADGE_STYLES[booking.status]
                            }`}
                          >
                            {booking.status}
                          </span>
                          <span className="rounded border border-stone-200 bg-[#F8F8F6] px-1.5 py-0.5 font-mono text-[10px] uppercase text-zinc-600">
                            {booking.source}
                          </span>
                        </div>

                        <p className="text-sm font-medium text-zinc-800">
                          {booking.offeringTitle}
                        </p>
                        <p className="font-mono text-xs text-zinc-600 tabular-nums">
                          {booking.bookingDate} · {booking.timeSlot} · {booking.customerPhone}
                        </p>
                        {booking.notes && (
                          <p className="pt-1 text-xs text-zinc-600">
                            Note: {booking.notes}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={`tel:${booking.customerPhone.replace(/\s+/g, "")}`}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 text-xs font-medium text-zinc-800 hover:bg-stone-50"
                        >
                          <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Call</span>
                        </a>
                        {whatsappLink && (
                          <a
                            href={whatsappLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 text-xs font-medium text-[#14532D] hover:bg-emerald-50/60"
                          >
                            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Send WhatsApp Confirmation</span>
                          </a>
                        )}
                      </div>
                    </div>

                    {/* One-click Status Actions */}
                    <div className="mt-4 flex flex-wrap gap-2 border-t border-stone-200/80 pt-3">
                      {booking.status !== "confirmed" &&
                        booking.status !== "completed" && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              handleBookingStatus(booking._id, "confirmed")
                            }
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#14532D] px-3.5 text-xs font-semibold text-white hover:bg-[#166534] disabled:opacity-50"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Confirm</span>
                          </button>
                        )}
                      {booking.status !== "completed" &&
                        booking.status !== "cancelled" && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              handleBookingStatus(booking._id, "completed")
                            }
                            className="inline-flex min-h-[44px] items-center rounded-lg border border-stone-300 bg-white px-3.5 text-xs font-medium text-zinc-800 hover:bg-stone-50 disabled:opacity-50"
                          >
                            Complete
                          </button>
                        )}
                      {booking.status !== "cancelled" &&
                        booking.status !== "completed" && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              handleBookingStatus(booking._id, "cancelled")
                            }
                            className="inline-flex min-h-[44px] items-center rounded-lg border border-rose-200 bg-rose-50/70 px-3.5 text-xs font-medium text-rose-800 hover:bg-rose-100 disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* TAB 2: OFFERINGS */}
        <section
          role="tabpanel"
          aria-labelledby="tab-offerings"
          hidden={activeTab !== "offerings"}
          className="mt-6 space-y-6"
        >
          {/* Add Offering Form */}
          <form
            onSubmit={handleCreateOffering}
            className="rounded-xl border border-stone-200/90 bg-white p-5"
          >
            <h2 className="text-base font-semibold text-zinc-900">
              Add Service or Course Batch
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="new-off-title"
                  className="mb-1 block text-xs font-medium text-zinc-700"
                >
                  Title
                </label>
                <input
                  id="new-off-title"
                  type="text"
                  required
                  placeholder="e.g. Signature Haircut & Finish"
                  value={newOffering.title}
                  onChange={(e) =>
                    setNewOffering((p) => ({ ...p, title: e.target.value }))
                  }
                  className="w-full min-h-[44px] rounded-lg border border-stone-300 px-3 py-2 text-zinc-900"
                />
              </div>
              <div>
                <label
                  htmlFor="new-off-cat"
                  className="mb-1 block text-xs font-medium text-zinc-700"
                >
                  Category
                </label>
                <input
                  id="new-off-cat"
                  type="text"
                  required
                  placeholder="e.g. Hair Studio or Admissions"
                  value={newOffering.category}
                  onChange={(e) =>
                    setNewOffering((p) => ({ ...p, category: e.target.value }))
                  }
                  className="w-full min-h-[44px] rounded-lg border border-stone-300 px-3 py-2 text-zinc-900"
                />
              </div>
              <div>
                <label
                  htmlFor="new-off-price"
                  className="mb-1 block text-xs font-medium text-zinc-700"
                >
                  Price Label
                </label>
                <input
                  id="new-off-price"
                  type="text"
                  required
                  placeholder="e.g. Starting ₹499"
                  value={newOffering.priceLabel}
                  onChange={(e) =>
                    setNewOffering((p) => ({ ...p, priceLabel: e.target.value }))
                  }
                  className="w-full min-h-[44px] rounded-lg border border-stone-300 px-3 py-2 text-zinc-900"
                />
              </div>
              <div>
                <label
                  htmlFor="new-off-dur"
                  className="mb-1 block text-xs font-medium text-zinc-700"
                >
                  Duration / Batch Info
                </label>
                <input
                  id="new-off-dur"
                  type="text"
                  required
                  placeholder="e.g. 45 mins or 8 Weeks"
                  value={newOffering.durationOrBatch}
                  onChange={(e) =>
                    setNewOffering((p) => ({
                      ...p,
                      durationOrBatch: e.target.value,
                    }))
                  }
                  className="w-full min-h-[44px] rounded-lg border border-stone-300 px-3 py-2 text-zinc-900"
                />
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="new-off-slots"
                  className="mb-1 block text-xs font-medium text-zinc-700"
                >
                  Available Slots (comma-separated)
                </label>
                <input
                  id="new-off-slots"
                  type="text"
                  required
                  value={newOffering.slotsText}
                  onChange={(e) =>
                    setNewOffering((p) => ({ ...p, slotsText: e.target.value }))
                  }
                  className="w-full min-h-[44px] rounded-lg border border-stone-300 px-3 py-2 font-mono text-sm text-zinc-900"
                />
              </div>
            </div>
            <div className="mt-4">
              <button
                type="submit"
                disabled={savingOffering}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#14532D] px-4 text-sm font-semibold text-white hover:bg-[#166534] disabled:opacity-60"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add Offering</span>
              </button>
            </div>
          </form>

          {/* Existing Offerings List */}
          <ul className="space-y-3">
            {offerings.map((item) => {
              const isEditing = editingOfferingId === item._id;
              return (
                <li
                  key={item._id}
                  className="rounded-xl border border-stone-200/90 bg-white p-4 sm:p-5"
                >
                  {isEditing ? (
                    <div className="space-y-3">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <input
                          aria-label="Edit title"
                          value={editOfferingDraft.title}
                          onChange={(e) =>
                            setEditOfferingDraft((d) => ({
                              ...d,
                              title: e.target.value,
                            }))
                          }
                          className="min-h-[44px] rounded-lg border border-stone-300 px-3 py-2 text-zinc-900"
                        />
                        <input
                          aria-label="Edit category"
                          value={editOfferingDraft.category}
                          onChange={(e) =>
                            setEditOfferingDraft((d) => ({
                              ...d,
                              category: e.target.value,
                            }))
                          }
                          className="min-h-[44px] rounded-lg border border-stone-300 px-3 py-2 text-zinc-900"
                        />
                        <input
                          aria-label="Edit price label"
                          value={editOfferingDraft.priceLabel}
                          onChange={(e) =>
                            setEditOfferingDraft((d) => ({
                              ...d,
                              priceLabel: e.target.value,
                            }))
                          }
                          className="min-h-[44px] rounded-lg border border-stone-300 px-3 py-2 text-zinc-900"
                        />
                        <input
                          aria-label="Edit duration or batch"
                          value={editOfferingDraft.durationOrBatch}
                          onChange={(e) =>
                            setEditOfferingDraft((d) => ({
                              ...d,
                              durationOrBatch: e.target.value,
                            }))
                          }
                          className="min-h-[44px] rounded-lg border border-stone-300 px-3 py-2 text-zinc-900"
                        />
                        <input
                          aria-label="Edit available slots"
                          value={editOfferingDraft.slotsText}
                          onChange={(e) =>
                            setEditOfferingDraft((d) => ({
                              ...d,
                              slotsText: e.target.value,
                            }))
                          }
                          className="sm:col-span-2 min-h-[44px] rounded-lg border border-stone-300 px-3 py-2 font-mono text-sm text-zinc-900"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={savingOffering}
                          onClick={() => handleSaveOfferingEdit(item._id)}
                          className="min-h-[44px] rounded-lg bg-[#14532D] px-4 text-xs font-semibold text-white"
                        >
                          Save Changes
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingOfferingId(null)}
                          className="min-h-[44px] rounded-lg border border-stone-300 px-4 text-xs font-medium text-zinc-700"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-base font-semibold text-zinc-900">
                            {item.title}
                          </span>
                          <span className="rounded border border-stone-200 bg-stone-50 px-2 py-0.5 text-[11px] text-zinc-600">
                            {item.category}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                              item.isActive
                                ? "border-emerald-200 bg-emerald-50 text-[#14532D]"
                                : "border-stone-200 bg-stone-100 text-zinc-500"
                            }`}
                          >
                            {item.isActive ? "Active" : "Hidden"}
                          </span>
                        </div>
                        <p className="font-mono text-xs text-zinc-600 tabular-nums">
                          {item.priceLabel} · {item.durationOrBatch}
                        </p>
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {item.availableSlots.map((slot) => (
                            <span
                              key={slot}
                              className="rounded border border-stone-200 bg-[#F8F8F6] px-2 py-0.5 font-mono text-[11px] text-zinc-700"
                            >
                              {slot}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleOfferingActive(item)}
                          className="min-h-[44px] rounded-lg border border-stone-300 bg-white px-3 text-xs font-medium text-zinc-800 hover:bg-stone-50"
                        >
                          {item.isActive ? "Hide" : "Activate"}
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditOffering(item)}
                          className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-stone-300 bg-white px-3 text-xs font-medium text-zinc-800 hover:bg-stone-50"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteOffering(item._id)}
                          aria-label={`Delete ${item.title}`}
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-rose-200 bg-rose-50/70 text-rose-800 hover:bg-rose-100"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        {/* TAB 3: WHATSAPP AUTO-REPLY & BUSINESS CONFIG */}
        <section
          role="tabpanel"
          aria-labelledby="tab-whatsapp"
          hidden={activeTab !== "whatsapp"}
          className="mt-6 space-y-6"
        >
          {/* Demo Preset Switcher */}
          <div className="rounded-xl border border-stone-200/90 bg-white p-5">
            <h2 className="text-sm font-semibold text-zinc-900">
              Live Client Demo Presets
            </h2>
            <p className="mt-1 text-xs text-zinc-600">
              Switch the entire database profile, offerings, and WhatsApp rules in one click for client walkthroughs.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {(["salon", "parlor", "institute"] as BusinessNiche[]).map((niche) => (
                <button
                  key={niche}
                  type="button"
                  disabled={applyingPreset !== null}
                  onClick={() => handleApplyPreset(niche)}
                  className={`min-h-[44px] rounded-lg border px-4 text-xs font-semibold capitalize transition-colors ${
                    config.niche === niche
                      ? "border-[#14532D] bg-[#14532D] text-white"
                      : "border-stone-300 bg-white text-zinc-800 hover:bg-stone-50"
                  }`}
                >
                  {applyingPreset === niche
                    ? `Loading ${niche}…`
                    : `Load ${niche} Preset`}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSaveConfig} className="space-y-6">
            {/* Environment Status & Toggles */}
            <div className="rounded-xl border border-stone-200/90 bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-zinc-900">
                  Auto-Reply & AI Controls
                </h2>
                <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] text-[#14532D]">
                  Click-to-chat ready · No API credentials required
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex min-h-[52px] cursor-pointer items-center justify-between gap-3 rounded-lg border border-stone-200 bg-[#F8F8F6] px-4 py-3">
                  <span>
                    <span className="block text-sm font-medium text-zinc-900">
                      WhatsApp Auto-Reply
                    </span>
                    <span className="block text-xs text-zinc-500">
                      Reply automatically to inbound text messages
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={config.autoReplyEnabled}
                    onChange={(e) =>
                      setConfig((p) => ({
                        ...p,
                        autoReplyEnabled: e.target.checked,
                      }))
                    }
                    className="h-5 w-5 accent-[#14532D]"
                  />
                </label>

                <label className="flex min-h-[52px] cursor-pointer items-center justify-between gap-3 rounded-lg border border-stone-200 bg-[#F8F8F6] px-4 py-3">
                  <span>
                    <span className="block text-sm font-medium text-zinc-900">
                      Grounded AI Reply Fallback
                    </span>
                    <span className="block text-xs text-zinc-500">
                      Use Gemini when no keyword rule matches
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={config.aiReplyEnabled}
                    onChange={(e) =>
                      setConfig((p) => ({
                        ...p,
                        aiReplyEnabled: e.target.checked,
                      }))
                    }
                    className="h-5 w-5 accent-[#14532D]"
                  />
                </label>
              </div>
            </div>

            {/* Business Profile */}
            <div className="rounded-xl border border-stone-200/90 bg-white p-5 space-y-4">
              <h2 className="text-base font-semibold text-zinc-900">
                Business Profile
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="cfg-name"
                    className="mb-1 block text-xs font-medium text-zinc-700"
                  >
                    Business Name
                  </label>
                  <input
                    id="cfg-name"
                    type="text"
                    required
                    value={config.businessName}
                    onChange={(e) =>
                      setConfig((p) => ({ ...p, businessName: e.target.value }))
                    }
                    className="w-full min-h-[44px] rounded-lg border border-stone-300 px-3 py-2 text-zinc-900"
                  />
                </div>
                <div>
                  <label
                    htmlFor="cfg-phone"
                    className="mb-1 block text-xs font-medium text-zinc-700"
                  >
                    Front-Desk Phone
                  </label>
                  <input
                    id="cfg-phone"
                    type="text"
                    required
                    value={config.phone}
                    onChange={(e) =>
                      setConfig((p) => ({ ...p, phone: e.target.value }))
                    }
                    className="w-full min-h-[44px] rounded-lg border border-stone-300 px-3 py-2 font-mono text-zinc-900"
                  />
                </div>
                <div>
                  <label
                    htmlFor="cfg-hours"
                    className="mb-1 block text-xs font-medium text-zinc-700"
                  >
                    Working Hours
                  </label>
                  <input
                    id="cfg-hours"
                    type="text"
                    required
                    value={config.workingHours}
                    onChange={(e) =>
                      setConfig((p) => ({ ...p, workingHours: e.target.value }))
                    }
                    className="w-full min-h-[44px] rounded-lg border border-stone-300 px-3 py-2 text-zinc-900"
                  />
                </div>
                <div>
                  <label
                    htmlFor="cfg-url"
                    className="mb-1 block text-xs font-medium text-zinc-700"
                  >
                    Booking Base URL
                  </label>
                  <input
                    id="cfg-url"
                    type="url"
                    required
                    value={config.bookingBaseUrl}
                    onChange={(e) =>
                      setConfig((p) => ({
                        ...p,
                        bookingBaseUrl: e.target.value,
                      }))
                    }
                    className="w-full min-h-[44px] rounded-lg border border-stone-300 px-3 py-2 font-mono text-sm text-zinc-900"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="cfg-addr"
                    className="mb-1 block text-xs font-medium text-zinc-700"
                  >
                    Address
                  </label>
                  <input
                    id="cfg-addr"
                    type="text"
                    required
                    value={config.address}
                    onChange={(e) =>
                      setConfig((p) => ({ ...p, address: e.target.value }))
                    }
                    className="w-full min-h-[44px] rounded-lg border border-stone-300 px-3 py-2 text-zinc-900"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="cfg-default"
                    className="mb-1 block text-xs font-medium text-zinc-700"
                  >
                    Default Fallback Reply (when no rule matches &amp; AI is off/unavailable)
                  </label>
                  <textarea
                    id="cfg-default"
                    rows={2}
                    required
                    value={config.defaultReplyText}
                    onChange={(e) =>
                      setConfig((p) => ({
                        ...p,
                        defaultReplyText: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-zinc-900"
                  />
                </div>
              </div>
            </div>

            {/* Keyword Rules */}
            <div className="rounded-xl border border-stone-200/90 bg-white p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-zinc-900">
                    Keyword Auto-Reply Rules
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Matched case-insensitively before invoking Gemini AI.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addRule}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-stone-300 bg-white px-3 text-xs font-medium text-zinc-800 hover:bg-stone-50"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add Rule</span>
                </button>
              </div>

              <div className="space-y-3">
                {config.autoReplyRules.map((rule, idx) => (
                  <div
                    key={rule.id}
                    className="rounded-lg border border-stone-200 bg-[#F8F8F6] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-zinc-600">
                        Rule #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeRule(idx)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded px-2 text-xs text-rose-700 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-zinc-700">
                        Trigger Keywords (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={rule.keywords.join(", ")}
                        onChange={(e) =>
                          updateRule(idx, {
                            keywords: e.target.value
                              .split(",")
                              .map((k) => k.trim()),
                          })
                        }
                        className="w-full min-h-[44px] rounded-lg border border-stone-300 bg-white px-3 py-2 font-mono text-xs text-zinc-900"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-zinc-700">
                        Reply Message
                      </label>
                      <textarea
                        rows={2}
                        value={rule.replyText}
                        onChange={(e) =>
                          updateRule(idx, { replyText: e.target.value })
                        }
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-zinc-900"
                      />
                    </div>

                    <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 text-xs font-medium text-zinc-700">
                      <input
                        type="checkbox"
                        checked={rule.includeBookingLink}
                        onChange={(e) =>
                          updateRule(idx, {
                            includeBookingLink: e.target.checked,
                          })
                        }
                        className="h-4 w-4 accent-[#14532D]"
                      />
                      <span>Append personalized booking link (?phone=...)</span>
                    </label>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={savingConfig}
              className="inline-flex min-h-[48px] items-center justify-center rounded-lg bg-[#14532D] px-6 text-sm font-semibold text-white hover:bg-[#166534] disabled:opacity-60"
            >
              {savingConfig ? "Saving…" : "Save WhatsApp & Business Settings"}
            </button>
          </form>
        </section>

        {/* TAB 4: MESSAGE LOGS & SIMULATOR */}
        <section
          role="tabpanel"
          aria-labelledby="tab-logs"
          hidden={activeTab !== "logs"}
          className="mt-6 space-y-6"
        >
          {/* Inbound Simulator */}
          <form
            onSubmit={handleSimulateInbound}
            className="rounded-xl border border-stone-200/90 bg-white p-5"
          >
            <h2 className="text-base font-semibold text-zinc-900">
              Test Auto-Reply Pipeline
            </h2>
            <p className="mt-0.5 text-xs text-zinc-600">
              Simulate an incoming customer WhatsApp text to verify Keyword Rules, Grounded Gemini AI, and Fallback logging.
            </p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                aria-label="Simulated sender phone"
                value={simPhone}
                onChange={(e) => setSimPhone(e.target.value)}
                placeholder="919847000111"
                className="sm:w-44 min-h-[44px] rounded-lg border border-stone-300 px-3 py-2 font-mono text-sm text-zinc-900"
              />
              <input
                type="text"
                aria-label="Simulated incoming message"
                value={simMessage}
                onChange={(e) => setSimMessage(e.target.value)}
                placeholder="e.g. Haircut rate ethra? or Do you have keratin on Sunday?"
                className="flex-1 min-h-[44px] rounded-lg border border-stone-300 px-3 py-2 text-sm text-zinc-900"
              />
              <button
                type="submit"
                disabled={simRunning || !simMessage.trim()}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#14532D] px-4 text-sm font-semibold text-white hover:bg-[#166534] disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{simRunning ? "Running…" : "Simulate"}</span>
              </button>
            </div>
          </form>

          {/* Logs List */}
          <div className="overflow-hidden rounded-xl border border-stone-200/90 bg-white">
            <div className="border-b border-stone-200 bg-stone-50/70 px-5 py-3">
              <h2 className="text-sm font-semibold text-zinc-900">
                Recent WhatsApp Message Logs
              </h2>
            </div>
            {logs.length === 0 ? (
              <p className="p-8 text-center text-sm text-zinc-500">
                No WhatsApp messages logged yet.
              </p>
            ) : (
              <ul className="divide-y divide-stone-200/80">
                {logs.map((log) => (
                  <li key={log._id} className="p-4 sm:px-5 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                            log.direction === "inbound"
                              ? "border-stone-300 bg-stone-100 text-zinc-800"
                              : "border-emerald-200 bg-emerald-50 text-[#14532D]"
                          }`}
                        >
                          {log.direction}
                        </span>
                        <span className="font-mono text-xs font-medium text-zinc-900">
                          {log.senderPhone}
                        </span>
                        {log.matchedRule && (
                          <span
                            className={`rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase ${
                              RULE_BADGE_STYLES[log.matchedRule]
                            }`}
                          >
                            {log.matchedRule}
                          </span>
                        )}
                        {log.direction === "inbound" && log.deliveryStatus && (
                          <span
                            className={`rounded border px-2 py-0.5 font-mono text-[10px] uppercase ${
                              log.deliveryStatus === "failed"
                                ? "border-red-200 bg-red-50 text-red-800"
                                : "border-stone-200 bg-stone-50 text-zinc-600"
                            }`}
                          >
                            Reply {log.deliveryStatus}
                          </span>
                        )}
                      </div>
                      <time className="font-mono text-[11px] text-zinc-500 tabular-nums">
                        {new Date(log.createdAt).toLocaleString()}
                      </time>
                    </div>
                    <p className="whitespace-pre-line text-sm text-zinc-700 leading-relaxed">
                      {log.messageBody}
                    </p>
                    {log.deliveryStatus === "failed" && log.deliveryError && (
                      <p className="text-xs text-red-700">{log.deliveryError}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
