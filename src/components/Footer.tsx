"use client";

import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t">
      <div className="mx-auto max-w-6xl px-4 py-6 flex items-center justify-between text-sm text-slate-600">
        <div>© Climetrics</div>
        <div className="flex items-center gap-4">
          <Link className="px-2 py-1 rounded-xl hover:bg-slate-50" href="/gamification">
            Gamification
          </Link>
          <Link className="px-2 py-1 rounded-xl hover:bg-slate-50" href="/impressum">
            Impressum
          </Link>
        </div>
      </div>
    </footer>
  );
}
