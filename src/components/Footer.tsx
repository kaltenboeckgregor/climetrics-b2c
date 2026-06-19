"use client";

import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t">
      <div className="mx-auto max-w-6xl px-4 py-6 space-y-5 text-sm text-slate-600">
        <section className="space-y-2">
          <h3 className="text-base font-semibold text-slate-800">How is the Resilience Score calculated?</h3>
          <p>
            The Resilience Score shows how exposed a location is to future climate stress in Austria. It combines
            three climate hazards — heat, extreme rain, and drought — into one clear view. (Wind is not yet
            included — see methodology.)
          </p>
          <p>
            Each risk area adds pressure to the overall result. Locations with more frequent or stronger projected
            climate impacts receive a lower score.
          </p>
          <p>
            The score starts from a high baseline and is reduced when climate risks increase. This helps compare sites
            quickly across regions and scenarios.
          </p>
          <p>
            If a location lies in a mapped flood zone, the final score can be limited to reflect structural flood
            exposure. This cap is shown transparently in the dashboard.
          </p>
          <p>
            In short: a higher score means better long-term resilience for planning and investment decisions.
          </p>
        </section>

        <div className="flex items-center justify-between border-t pt-4">
          <div>Climenario</div>
          <Link className="px-2 py-1 rounded-xl hover:bg-slate-50" href="/impressum">
            Legal Notice
          </Link>
        </div>
      </div>
    </footer>
  );
}
