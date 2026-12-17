import type { AutoReplyRule, BusinessNiche } from "@/models/BusinessConfig";

export interface OfferingPreset {
  title: string;
  category: string;
  priceLabel: string;
  durationOrBatch: string;
  availableSlots: string[];
  isActive: boolean;
}

export interface BusinessPreset {
  niche: BusinessNiche;
  label: string;
  tagline: string;
  businessName: string;
  phone: string;
  address: string;
  workingHours: string;
  defaultReplyText: string;
  autoReplyRules: AutoReplyRule[];
  offerings: OfferingPreset[];
}

export function normalizePhone(raw: string): string {
  return raw.replace(/[^\d+]/g, "").trim();
}

export function normalizeWhatsAppDigits(raw: string): string {
  return raw.replace(/\D/g, "");
}

export function buildBookingLink(baseUrl: string, phone?: string): string {
  const cleanBase = (baseUrl || process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000").replace(/\/+$/, "");
  if (!phone) return `${cleanBase}/book`;
  const cleanPhone = normalizeWhatsAppDigits(phone);
  return cleanPhone
    ? `${cleanBase}/book?phone=${encodeURIComponent(cleanPhone)}`
    : `${cleanBase}/book`;
}

export const BUSINESS_PRESETS: Record<BusinessNiche, BusinessPreset> = {
  salon: {
    niche: "salon",
    label: "Hair & Grooming Salon",
    tagline: "Precision haircuts, grooming rituals, and scalp care by appointment.",
    businessName: "Atelier Noor Hair & Grooming",
    phone: "+91 98470 42110",
    address: "2nd Floor, Cedar Arcade, Edappally Toll, Kochi 682024",
    workingHours: "Mon – Sun · 09:30 AM – 08:30 PM",
    defaultReplyText:
      "Thank you for contacting Atelier Noor Hair & Grooming. View our services and pick a slot directly using the link below.",
    autoReplyRules: [
      {
        id: "rule-price",
        keywords: ["price", "rate", "cost", "fee", "charge", "tariff", "ethra"],
        replyText:
          "Haircuts & styling start at ₹499, Beard & Detox Rituals at ₹399, and Keratin Smooth Therapy at ₹3,499. Full menu and open slots are on our booking page:",
        includeBookingLink: true,
      },
      {
        id: "rule-timing",
        keywords: ["time", "timing", "hours", "open", "close", "when", "samayam"],
        replyText:
          "We are open daily (Mon – Sun) from 09:30 AM to 08:30 PM. You can reserve a chair online anytime:",
        includeBookingLink: true,
      },
      {
        id: "rule-location",
        keywords: ["location", "address", "where", "map", "route", "evide"],
        replyText:
          "Find us at 2nd Floor, Cedar Arcade, Edappally Toll, Kochi 682024. Parking is available in the basement.",
        includeBookingLink: false,
      },
      {
        id: "rule-booking",
        keywords: ["book", "appointment", "slot", "schedule", "reserve", "haircut"],
        replyText:
          "You can confirm your appointment in 30 seconds without waiting on call. Pick your service and slot here:",
        includeBookingLink: true,
      },
    ],
    offerings: [
      {
        title: "Signature Haircut & Finish",
        category: "Hair Studio",
        priceLabel: "Starting ₹499",
        durationOrBatch: "45 mins",
        availableSlots: ["10:00 AM", "11:30 AM", "01:00 PM", "03:30 PM", "05:30 PM", "07:00 PM"],
        isActive: true,
      },
      {
        title: "Precision Beard & Hot Towel Ritual",
        category: "Grooming",
        priceLabel: "₹399",
        durationOrBatch: "30 mins",
        availableSlots: ["10:30 AM", "12:00 PM", "02:30 PM", "04:30 PM", "06:30 PM"],
        isActive: true,
      },
      {
        title: "Keratin Smooth & Bond Repair",
        category: "Hair Treatment",
        priceLabel: "Starting ₹3,499",
        durationOrBatch: "2 hrs 15 mins",
        availableSlots: ["10:00 AM", "01:30 PM", "04:00 PM"],
        isActive: true,
      },
      {
        title: "Botanical Scalp Detox Spa",
        category: "Scalp & Wellness",
        priceLabel: "₹1,199",
        durationOrBatch: "60 mins",
        availableSlots: ["11:00 AM", "02:00 PM", "04:30 PM", "06:30 PM"],
        isActive: true,
      },
      {
        title: "Occasion Styling & Grooming",
        category: "Event Prep",
        priceLabel: "Starting ₹1,899",
        durationOrBatch: "75 mins",
        availableSlots: ["09:30 AM", "12:30 PM", "03:30 PM", "06:00 PM"],
        isActive: true,
      },
    ],
  },
  parlor: {
    niche: "parlor",
    label: "Beauty Parlor & Aesthetics",
    tagline: "Skin rituals, brow artistry, and bridal beauty sessions in a calm studio.",
    businessName: "Veda Botanical Beauty Studio",
    phone: "+91 98470 55820",
    address: "11/42 Avenue Road, Panampilly Nagar, Kochi 682036",
    workingHours: "Tue – Sun · 10:00 AM – 07:30 PM (Mon Closed)",
    defaultReplyText:
      "Thank you for reaching Veda Botanical Beauty Studio. Browse our treatments and reserve your preferred time below.",
    autoReplyRules: [
      {
        id: "rule-price",
        keywords: ["price", "rate", "cost", "facial", "bridal", "ethra"],
        replyText:
          "Signature Botanical Facials start at ₹1,299, Brow & Threading from ₹199, and Bridal Trials at ₹2,500. View all treatments & book here:",
        includeBookingLink: true,
      },
      {
        id: "rule-timing",
        keywords: ["time", "timing", "hours", "open", "monday", "samayam"],
        replyText:
          "We are open Tuesday to Sunday from 10:00 AM to 07:30 PM (closed on Mondays). Book your slot online:",
        includeBookingLink: true,
      },
      {
        id: "rule-location",
        keywords: ["location", "address", "where", "panampilly", "evide"],
        replyText:
          "Visit us at 11/42 Avenue Road, Panampilly Nagar, Kochi 682036 (near Central Park Walkway).",
        includeBookingLink: false,
      },
      {
        id: "rule-booking",
        keywords: ["book", "appointment", "slot", "makeup", "wax", "manicure"],
        replyText:
          "Tap the link below to select your beauty treatment and reserve a private session:",
        includeBookingLink: true,
      },
    ],
    offerings: [
      {
        title: "Radiance Botanical Facial",
        category: "Skin Care",
        priceLabel: "Starting ₹1,299",
        durationOrBatch: "60 mins",
        availableSlots: ["10:30 AM", "12:00 PM", "02:30 PM", "04:30 PM", "06:00 PM"],
        isActive: true,
      },
      {
        title: "Brow Architecture & Threading",
        category: "Brows & Lashes",
        priceLabel: "₹249",
        durationOrBatch: "20 mins",
        availableSlots: ["10:00 AM", "11:00 AM", "01:00 PM", "03:30 PM", "05:30 PM"],
        isActive: true,
      },
      {
        title: "Bridal Makeup Consultation & Trial",
        category: "Bridal Studio",
        priceLabel: "₹2,500",
        durationOrBatch: "90 mins",
        availableSlots: ["11:00 AM", "02:00 PM", "04:30 PM"],
        isActive: true,
      },
      {
        title: "Classic Gel Manicure & Pedicure",
        category: "Nail Care",
        priceLabel: "Starting ₹999",
        durationOrBatch: "75 mins",
        availableSlots: ["10:30 AM", "01:30 PM", "04:00 PM", "05:30 PM"],
        isActive: true,
      },
    ],
  },
  institute: {
    niche: "institute",
    label: "Coaching & Training Institute",
    tagline: "Small-batch career training, exam prep, and 1-on-1 counseling sessions.",
    businessName: "Apex Skill & Tech Academy",
    phone: "+91 98470 77310",
    address: "3rd Floor, Meridian Centre, Kaloor Junction, Kochi 682017",
    workingHours: "Mon – Sat · 08:30 AM – 07:00 PM",
    defaultReplyText:
      "Thanks for messaging Apex Skill & Tech Academy. You can reserve a demo class or admission counseling slot using the link below.",
    autoReplyRules: [
      {
        id: "rule-price",
        keywords: ["fee", "fees", "price", "cost", "tuition", "course", "ethra"],
        replyText:
          "Course fees range from ₹6,500 (IELTS & Spoken English) to ₹14,500 (Full-Stack Cohort). Career counseling & demo classes are complimentary. See batches:",
        includeBookingLink: true,
      },
      {
        id: "rule-timing",
        keywords: ["batch", "timing", "time", "hours", "morning", "weekend", "samayam"],
        replyText:
          "We run Morning (08:30 AM), Midday (11:30 AM), Evening (05:00 PM), and Weekend batches, Mon–Sat 08:30 AM – 07:00 PM. Reserve a seat:",
        includeBookingLink: true,
      },
      {
        id: "rule-location",
        keywords: ["location", "address", "kaloor", "where", "evide"],
        replyText:
          "Our campus is at 3rd Floor, Meridian Centre, Kaloor Junction, Kochi 682017 (2 mins walk from Kaloor Metro).",
        includeBookingLink: false,
      },
      {
        id: "rule-booking",
        keywords: ["admission", "join", "enroll", "demo", "book", "seat", "counseling"],
        replyText:
          "Reserve your seat for an upcoming batch or book a free 1-on-1 academic counseling session here:",
        includeBookingLink: true,
      },
    ],
    offerings: [
      {
        title: "Full-Stack Web Engineering Cohort",
        category: "Software & Tech",
        priceLabel: "₹14,500 / course",
        durationOrBatch: "12 Weeks · Mon–Fri",
        availableSlots: ["08:30 AM Batch", "11:30 AM Batch", "05:00 PM Batch"],
        isActive: true,
      },
      {
        title: "Data Analytics & Python Bootcamp",
        category: "Data & AI",
        priceLabel: "₹11,500 / course",
        durationOrBatch: "8 Weeks · Hybrid",
        availableSlots: ["09:00 AM Batch", "02:00 PM Batch", "Weekend 10:00 AM"],
        isActive: true,
      },
      {
        title: "IELTS & Professional English Mastery",
        category: "Language & Exam Prep",
        priceLabel: "₹6,500 / course",
        durationOrBatch: "6 Weeks · Daily",
        availableSlots: ["08:30 AM Batch", "11:00 AM Batch", "04:00 PM Batch"],
        isActive: true,
      },
      {
        title: "1-on-1 Career & Admission Counseling",
        category: "Admissions",
        priceLabel: "Free Session",
        durationOrBatch: "30 mins",
        availableSlots: ["10:00 AM", "12:00 PM", "03:00 PM", "05:30 PM"],
        isActive: true,
      },
    ],
  },
};
