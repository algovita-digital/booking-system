# Algovita Digital — Booking System & WhatsApp Concierge

A production-ready full-stack web application built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **MongoDB (Mongoose)**, deployable as a single project on **Vercel**.

Designed for salons, beauty parlors, and coaching/training institutes:
- **Public Landing (`/`)**: Editorial service/course catalog with transparent pricing, operating hours, direct booking links, and a live client demo preset switcher (`Salon`, `Beauty Parlor`, `Institute`).
- **Appointment & Batch Booking (`/book`)**: Guided single-column booking flow with `?phone=` pre-fill support from WhatsApp links, real-time slot availability checks, server-side double-booking prevention, and a WhatsApp confirmation receipt.
- **Mobile-First Admin Console (`/admin`)**: Passcode-protected via HTTP-only HMAC-signed session cookies (`ADMIN_PASSCODE`). Manage bookings (`Confirm`, `Complete`, `Cancel`, direct `tel:` & `wa.me/` links), offerings/slots, WhatsApp keyword auto-reply rules, grounded Gemini AI fallback, and live message logs + simulator.
- **WhatsApp Cloud API Webhook (`/api/webhook/whatsapp`)**: Meta webhook verification (`GET`), idempotent inbound logging (`whatsappMessageId`), keyword-rule matching, strictly grounded `@google/genai` AI fallback (`src/lib/aiReply.ts`), and safe fallback replies. Failed processing or live delivery returns a non-2xx response so Meta can retry; failed inbound messages remain retryable instead of being discarded as duplicates.

---

## Local Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and fill in your credentials:
   ```bash
   cp .env.example .env.local
   ```
   Required variables:
   - `MONGODB_URI`: MongoDB Atlas or local connection string. On first request, `ensureSeeded()` automatically seeds realistic sample data if the database is empty.
   - `ADMIN_PASSCODE`: Passcode used to sign in to `/admin`.
   - `SESSION_SECRET`: Optional separate HMAC secret for signing admin session cookies (defaults to `ADMIN_PASSCODE`).
   - `NEXT_PUBLIC_BASE_URL`: Public URL of your app (e.g., `http://localhost:3000` locally, or `https://your-app.vercel.app` in production) used inside WhatsApp booking links.

   WhatsApp Cloud API credentials and Gemini API keys are not required. `/admin` opens a customer chat through `wa.me` for confirmation.

3. **Run the development server**:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` for the showcase, `http://localhost:3000/book` for booking, and `http://localhost:3000/admin` for the admin panel.

---

## Deploying to Vercel

1. Push this repository to GitHub/GitLab/Bitbucket and import it into **Vercel**.
2. In **Project Settings → Environment Variables**, add:
   - `MONGODB_URI`
   - `ADMIN_PASSCODE`
   - `SESSION_SECRET`
   - `NEXT_PUBLIC_BASE_URL` (set to `https://your-project.vercel.app`)
3. Deploy. No separate backend server is required.
4. Sign in to `/admin` and use **Send WhatsApp Confirmation** to open the customer's chat with a prefilled `wa.me` link. No WhatsApp webhook or Cloud API configuration is used for bookings.
