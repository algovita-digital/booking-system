import Link from "next/link";
import { CalendarCheck2, ShieldCheck } from "lucide-react";

interface SiteHeaderProps {
  businessName: string;
  activePath?: "/" | "/book" | "/admin";
}

export function SiteHeader({ businessName, activePath = "/" }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-stone-200/90 bg-[#F8F8F6]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex min-h-[44px] items-center gap-2.5 text-zinc-900 transition-colors hover:text-[#14532D]"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-md border border-stone-300 bg-white text-[#14532D]">
            <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="flex flex-col">
            <span className="text-sm font-semibold tracking-tight leading-tight">
              {businessName}
            </span>
            <span className="font-mono text-[11px] text-zinc-500 leading-tight">
              Powered by Algovita Digital
            </span>
          </span>
        </Link>

        <nav aria-label="Primary navigation" className="flex items-center gap-1.5 sm:gap-2">
          <Link
            href="/"
            className={`inline-flex h-10 shrink-0 items-center whitespace-nowrap rounded-lg px-3 text-sm font-medium transition-colors ${
              activePath === "/"
                ? "bg-white text-zinc-900 border border-stone-200 shadow-xs"
                : "text-zinc-600 hover:bg-stone-200/60 hover:text-zinc-900"
            }`}
          >
            Overview
          </Link>
          <Link
            href="/book"
            className={`inline-flex h-10 shrink-0 items-center whitespace-nowrap rounded-lg px-3.5 text-sm font-medium shadow-xs transition-colors ${
              activePath === "/book"
                ? "bg-[#14532D] text-white"
                : "bg-[#14532D] text-white hover:bg-[#166534]"
            }`}
          >
            Book Slot
          </Link>
          <Link
            href="/admin"
            className={`inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-sm font-medium transition-colors ${
              activePath === "/admin"
                ? "border-zinc-900 bg-zinc-900 text-white shadow-xs"
                : "border-stone-200 bg-white text-zinc-700 hover:border-stone-300 hover:text-zinc-900"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Admin</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
