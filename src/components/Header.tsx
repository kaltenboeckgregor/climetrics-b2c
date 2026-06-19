"use client";

import Link from "next/link";
import { useState } from "react";

/**
 * Language switcher — structure only.
 * English is the active language. German is shown as "coming soon".
 * When a LocaleContext is added, wire the active locale through here.
 */
function LanguageSwitcher() {
  const [active] = useState<"en" | "de">("en");

  return (
    <div className="flex items-center gap-1 text-xs border rounded-full px-2 py-0.5 bg-white/60 dark:bg-slate-800/60">
      <span
        className={
          active === "en"
            ? "font-semibold text-slate-800 dark:text-slate-100"
            : "text-slate-400"
        }
        aria-current={active === "en" ? "true" : undefined}
      >
        EN
      </span>
      <span className="text-slate-300 dark:text-slate-600 select-none">|</span>
      <span
        className="text-slate-400 cursor-not-allowed"
        title="German translation coming soon"
        aria-disabled="true"
      >
        DE
      </span>
    </div>
  );
}

export default function Header() {
  return (
    <header className="sticky top-0 z-40 glass border-b">
      <div className="mx-auto max-w-6xl h-16 px-4 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="clim-g" x1="0" y1="24" x2="24" y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#10b981" />
                <stop offset="100%" stopColor="#3b82f6" />
              </linearGradient>
            </defs>
            <path d="M3 20C5 13 11 7 21 4C17 9 13 14 8 20H3Z" fill="url(#clim-g)" />
            <path
              d="M8 20C11 15 16 11 21 4C21 11 18 17 12 20H8Z"
              fill="url(#clim-g)"
              fillOpacity="0.45"
            />
          </svg>
          <span className="font-semibold tracking-tight">Climenario</span>
          <span className="ml-2 text-xs px-2 py-0.5 border rounded-full">Beta</span>
        </Link>

        {/* Nav */}
        <nav className="hidden sm:flex items-center gap-3 text-sm">
          <Link className="btn btn-quiet" href="/standortauswahl">
            Map
          </Link>
          <Link className="btn btn-quiet" href="/dashboard">
            Dashboard
          </Link>
          <Link className="btn btn-quiet" href="/#faq">
            FAQ
          </Link>
          <Link className="btn btn-quiet" href="/pricing">
            Pricing
          </Link>
          {/* Opens in new tab so users can keep the free dashboard open */}
          <a
            href={process.env.NEXT_PUBLIC_ENTERPRISE_URL ?? "http://localhost:3001/enterprise"}
            target="_blank"
            rel="noopener noreferrer"
            className="btn text-xs px-3 py-1 rounded-full border border-emerald-500/50 text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:border-emerald-500/40 dark:hover:bg-emerald-950/30 transition-colors font-medium"
          >
            Enterprise ↗
          </a>
          <LanguageSwitcher />
        </nav>
      </div>
    </header>
  );
}
