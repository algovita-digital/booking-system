"use client";

import { useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";

interface AdminLoginProps {
  businessName: string;
  passcodeConfigured: boolean;
}

export function AdminLogin({
  businessName,
  passcodeConfigured,
}: AdminLoginProps) {
  const router = useRouter();
  const inputId = useId();
  const [passcode, setPasscode] = useState("");
  const [showPasscode, setShowPasscode] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!passcode.trim()) {
      setError("Enter the admin passcode.");
      document.getElementById(inputId)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });

      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error || "Sign-in failed.");
        return;
      }

      router.refresh();
    } catch {
      setError("Network error while verifying passcode.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader businessName={businessName} activePath="/admin" />

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-xl border border-stone-200/90 bg-white p-6 sm:p-8">
          <div className="flex items-center gap-2.5 text-zinc-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 bg-[#F8F8F6] text-[#14532D]">
              <Lock className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">
                Admin Console
              </h1>
              <p className="text-xs text-zinc-500">
                Manage bookings, offerings, and WhatsApp auto-replies
              </p>
            </div>
          </div>

          {!passcodeConfigured && (
            <div
              role="status"
              className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900"
            >
              <code className="font-mono font-semibold">ADMIN_PASSCODE</code> is not set in environment variables. Add it to{" "}
              <code className="font-mono">.env.local</code> (or Vercel Project Settings) to enable admin login.
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <div>
              <label
                htmlFor={inputId}
                className="mb-1.5 block text-sm font-medium text-zinc-800"
              >
                Admin Passcode
              </label>
              <div className="relative flex items-center">
                <input
                  id={inputId}
                  name="passcode"
                  type={showPasscode ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={passcode}
                  onChange={(e) => {
                    setPasscode(e.target.value);
                    setError("");
                  }}
                  placeholder="Enter admin passcode"
                  className="w-full min-h-[46px] rounded-lg border border-stone-300 bg-white pr-12 pl-3.5 py-2 font-mono text-zinc-900"
                />
                <button
                  type="button"
                  onClick={() => setShowPasscode((prev) => !prev)}
                  aria-pressed={showPasscode}
                  aria-label={showPasscode ? "Hide passcode" : "Show passcode"}
                  className="absolute right-1.5 inline-flex h-10 w-10 items-center justify-center rounded-md text-zinc-500 hover:bg-stone-100 hover:text-zinc-900"
                >
                  {showPasscode ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || !passcodeConfigured}
              className="w-full min-h-[46px] rounded-lg bg-[#14532D] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#166534] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Signing in…" : "Sign in to Admin"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
