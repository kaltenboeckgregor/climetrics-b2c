import { Fragment } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pricing — Climenario",
  description:
    "Four transparent pricing plans, all built on the same ÖKS15 / AAR2-CCIP climate data (1 km resolution) and the same scoring engine. Plans differ only in features, not in data quality or accuracy.",
};

// ---------------------------------------------------------------------------
// Plan definitions
//
// IMPORTANT: All plans use the exact same climate data (ÖKS15 / AAR2-CCIP,
// 1 km resolution, all of Austria) plus official HORA flood zones, and the
// exact same scoring engine.
// Plans differ ONLY in feature scope (locations, export, scenario
// comparison, adaptation & funding modules, support level) — never in data
// resolution, model count, or accuracy.
// ---------------------------------------------------------------------------

type PlanTier = "Basic" | "Pro" | "Ultra" | "Enterprise";

interface Plan {
  name: PlanTier;
  price: string;
  priceNote: string;
  description: string;
  dataNote: string;
  highlighted: boolean;
  ctaLabel: string;
  ctaHref: string;
  badge?: string;
  statusNote?: string;
}

const PLANS: Plan[] = [
  {
    name: "Basic",
    price: "€0",
    priceNote: "forever",
    description:
      "The full resilience score for one location, anytime. Same climate data and scoring engine as every other plan — ideal for a quick, no-signup check.",
    dataNote: "ÖKS15 / AAR2-CCIP · 1 km",
    highlighted: false,
    ctaLabel: "Start for free",
    ctaHref: "/dashboard?plan=basic",
  },
  {
    name: "Pro",
    price: "€9",
    priceNote: "/ month",
    description:
      "Adds uncertainty ranges, trend analysis, compound-event detection, and baseline comparisons on top of the same underlying score — for a richer picture of model agreement and risk drivers.",
    dataNote: "ÖKS15 / AAR2-CCIP · 1 km",
    highlighted: true,
    ctaLabel: "Try Pro now",
    ctaHref: "/coming-soon?plan=pro",
    badge: "Most popular",
  },
  {
    name: "Ultra",
    price: "€29",
    priceNote: "/ month",
    description:
      "Adds multi-location tracking, PDF export, and full scenario comparison tools for portfolios — the underlying climate data and score are identical to Basic and Pro.",
    dataNote: "ÖKS15 / AAR2-CCIP · 1 km",
    highlighted: false,
    ctaLabel: "Try Ultra",
    ctaHref: "/coming-soon?plan=ultra",
    badge: "Most features",
  },
  {
    name: "Enterprise",
    price: "Custom",
    priceNote: "",
    description:
      "All Ultra capabilities plus batch/portfolio processing, custom reporting, API access, and dedicated support for financial institutions and large property portfolios.",
    dataNote: "ÖKS15 / AAR2-CCIP · 1 km",
    highlighted: false,
    ctaLabel: "Contact us",
    ctaHref: "#",
  },
];

// ---------------------------------------------------------------------------
// Feature comparison table
// ---------------------------------------------------------------------------

interface FeatureRow {
  label: string;
  basic: string | boolean;
  pro: string | boolean;
  ultra: string | boolean;
  enterprise: string | boolean;
  category?: string;
}

const FEATURES: FeatureRow[] = [
  // Data & methodology — identical across every plan, shown for transparency
  { label: "Climate data source",         basic: "ÖKS15 / AAR2-CCIP", pro: "ÖKS15 / AAR2-CCIP", ultra: "ÖKS15 / AAR2-CCIP", enterprise: "ÖKS15 / AAR2-CCIP", category: "Data & methodology (identical on every plan)" },
  { label: "Spatial resolution",          basic: "1 km",              pro: "1 km",              ultra: "1 km",              enterprise: "1 km" },
  { label: "Scoring engine",               basic: "Same",              pro: "Same",              ultra: "Same",              enterprise: "Same" },
  { label: "Flood zone cap (HORA)",       basic: "Same",              pro: "Same",              ultra: "Same",              enterprise: "Same" },
  // Analysis
  { label: "Resilience score",            basic: true,  pro: true,  ultra: true,  enterprise: true,  category: "Analysis" },
  { label: "All 3 SSP scenarios",         basic: true,  pro: true,  ultra: true,  enterprise: true  },
  { label: "Today + future warming levels", basic: true, pro: true, ultra: true,  enterprise: true  },
  { label: "Custom year slider",          basic: true,  pro: true,  ultra: true,  enterprise: true  },
  { label: "Uncertainty bands (p10–p90)", basic: false, pro: true,  ultra: true,  enterprise: true  },
  { label: "Per-decade trend analysis",   basic: false, pro: true,  ultra: true,  enterprise: true  },
  { label: "Baseline comparison",         basic: false, pro: true,  ultra: true,  enterprise: true  },
  { label: "Compound event analysis",     basic: false, pro: true,  ultra: true,  enterprise: true  },
  { label: "Number of saved locations",   basic: "1",   pro: "5",   ultra: "50",  enterprise: "Unlimited" },
  // Output
  { label: "PDF report export",           basic: false, pro: true,  ultra: true,  enterprise: true,  category: "Output" },
  { label: "API access",                  basic: false, pro: false, ultra: false, enterprise: "Coming soon" },
  { label: "Webhook notifications",       basic: false, pro: false, ultra: false, enterprise: "Coming soon" },
  { label: "Portfolio / batch analysis",  basic: false, pro: false, ultra: false, enterprise: "Coming soon" },
  { label: "White-label reports",         basic: false, pro: false, ultra: false, enterprise: "Coming soon" },
  // Support
  { label: "Community support",           basic: true,  pro: true,  ultra: true,  enterprise: true,  category: "Support" },
  { label: "Priority email support",      basic: false, pro: true,  ultra: true,  enterprise: true  },
  { label: "Dedicated account manager",   basic: false, pro: false, ultra: false, enterprise: true  },
];

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function Check({ value }: { value: boolean | string }) {
  if (typeof value === "string") {
    return (
      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
        {value}
      </span>
    );
  }
  if (value === true) {
    return (
      <svg className="w-5 h-5 text-emerald-500 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
      </svg>
    );
  }
  return (
    <svg className="w-5 h-5 text-slate-200 dark:text-slate-700 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
    </svg>
  );
}

function PlanCard({ plan }: { plan: Plan }) {
  return (
    <div
      className={[
        "flex flex-col rounded-2xl p-7 border transition-shadow",
        plan.highlighted
          ? "border-emerald-500 ring-2 ring-emerald-500 shadow-lg bg-white dark:bg-slate-900"
          : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900",
      ].join(" ")}
    >
      {plan.badge && (
        <div className="mb-3">
          <span className={`text-xs font-bold px-3 py-1 rounded-full ${
            plan.highlighted
              ? "bg-emerald-500 text-white"
              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
          }`}>
            {plan.badge}
          </span>
        </div>
      )}

      <h2 className="text-xl font-bold mb-1">{plan.name}</h2>

      <div className="mb-3">
        <span className="inline-block text-xs font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
          {plan.dataNote}
        </span>
      </div>

      <p className="text-slate-500 dark:text-slate-400 text-sm mb-4 leading-relaxed flex-1">
        {plan.description}
      </p>

      <div className="mb-5">
        <span className="text-4xl font-extrabold">{plan.price}</span>
        {plan.priceNote && (
          <span className="text-slate-400 text-sm ml-1">{plan.priceNote}</span>
        )}
      </div>

      <Link
        href={plan.ctaHref}
        className={[
          "block text-center py-2.5 px-4 rounded-xl font-semibold text-sm transition-colors",
          plan.highlighted
            ? "bg-emerald-500 hover:bg-emerald-600 text-white"
            : plan.name === "Enterprise"
            ? "border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
            : "border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200",
        ].join(" ")}
      >
        {plan.ctaLabel}
      </Link>

      {plan.statusNote && (
        <p className="mt-3 text-xs text-amber-600 dark:text-amber-400 leading-relaxed">
          ⚠ {plan.statusNote}
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// FAQ
// ---------------------------------------------------------------------------

const FAQ_ITEMS = [
  {
    q: "Do I need to sign up for the Basic plan?",
    a: "No. The free dashboard is accessible immediately — no account required. Just pick a location and get your climate risk score instantly.",
  },
  {
    q: "What is the difference between Basic and Pro?",
    a: "Both use the exact same ÖKS15 / AAR2-CCIP climate data (1 km resolution) and the exact same scoring engine. Pro adds uncertainty bands, trend analysis, baseline comparisons, compound event detection, and more saved locations — giving you a richer analysis, not a more accurate one.",
  },
  {
    q: "Does Ultra use better or more accurate climate data than Basic or Pro?",
    a: "No. All plans use the exact same ÖKS15 / AAR2-CCIP climate data (1 km resolution) and the same scoring engine. Ultra simply unlocks more locations, full scenario comparison, and PDF export — the underlying climate analysis is identical across every plan.",
  },
  {
    q: "What data does Climenario use?",
    a: "Every plan uses ÖKS15 / AAR2-CCIP — the official Austrian climate-change projections at 1 km resolution, bias-corrected and prepared by GeoSphere Austria for the Austrian Assessment Report (AAR2) — plus official HORA flood zone data. All plans cover the whole of Austria under three emissions scenarios (SSP1-2.6, SSP2-4.5, SSP5-8.5).",
  },
  {
    q: "Does the scoring change between plans?",
    a: "No. All plans use the exact same scoring engine. Paid plans differ only in features — such as number of locations, PDF/API export, scenario comparison, and adaptation & funding modules — never in data quality or accuracy.",
  },
  {
    q: "Is Enterprise suitable for financial institutions?",
    a: "Yes. The Enterprise plan is designed for portfolio-level analysis and large-scale batch assessments. Dedicated support, API access, and white-label reports are planned for this tier.",
  },
];

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function PricingPage() {
  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Header />
      {/* Hero */}
      <section className="max-w-4xl mx-auto px-4 pt-20 pb-12 text-center">
        <div className="inline-block mb-4 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 text-xs font-semibold uppercase tracking-wide">
          Simple pricing
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight mb-4">
          Start free. Scale as you need.
          <br />
          <span className="text-emerald-600 dark:text-emerald-400">Four tiers, one scoring engine.</span>
        </h1>
        <p className="text-lg text-slate-500 dark:text-slate-400 max-w-2xl mx-auto">
          Every plan uses the exact same ÖKS15 / AAR2-CCIP climate data (1 km resolution) and the
          exact same scoring engine. Basic is permanently free. Paid plans add features — more
          locations, deeper analysis, export, and support — never a different or &ldquo;more accurate&rdquo; model.
        </p>
      </section>

      {/* Plan cards */}
      <section className="max-w-6xl mx-auto px-4 pb-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {PLANS.map((plan) => (
            <PlanCard key={plan.name} plan={plan} />
          ))}
        </div>
      </section>

      {/* Architecture note */}
      <section className="max-w-3xl mx-auto px-4 pb-12">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          <p className="font-semibold text-slate-800 dark:text-slate-200 mb-2">
            One scoring engine, identical data on every plan
          </p>
          <p>
            All plans use the same climate data: ÖKS15 / AAR2-CCIP at 1 km resolution for all of
            Austria, plus official HORA flood zones. The scoring engine is identical across every plan — paid plans differ only in
            features (e.g. number of locations, PDF/API export, scenario comparison, adaptation &amp;
            funding modules), never in data quality or accuracy.
          </p>
        </div>
      </section>

      {/* Feature table */}
      <section className="max-w-6xl mx-auto px-4 pb-20">
        <h2 className="text-2xl font-bold text-center mb-8">Compare plans</h2>
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
          <table className="w-full text-sm min-w-[640px]">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800">
                <th className="text-left py-4 px-5 font-medium text-slate-500 w-2/5">Feature</th>
                {PLANS.map((p) => (
                  <th
                    key={p.name}
                    className={[
                      "py-4 px-3 text-center font-bold text-sm",
                      p.highlighted
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-slate-700 dark:text-slate-200",
                    ].join(" ")}
                  >
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {FEATURES.map((row, i) => (
                <Fragment key={i}>
                  {row.category && (
                    <tr className="bg-slate-50 dark:bg-slate-800/50">
                      <td
                        colSpan={5}
                        className="py-2 px-5 text-xs font-semibold uppercase tracking-widest text-slate-400"
                      >
                        {row.category}
                      </td>
                    </tr>
                  )}
                  <tr className="border-t border-slate-50 dark:border-slate-800 hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <td className="py-3 px-5 text-slate-600 dark:text-slate-300">{row.label}</td>
                    <td className="py-3 px-3 text-center"><Check value={row.basic} /></td>
                    <td className="py-3 px-3 text-center"><Check value={row.pro} /></td>
                    <td className="py-3 px-3 text-center"><Check value={row.ultra} /></td>
                    <td className="py-3 px-3 text-center"><Check value={row.enterprise} /></td>
                  </tr>
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-3xl mx-auto px-4 pb-24">
        <h2 className="text-2xl font-bold text-center mb-8">Frequently asked questions</h2>
        <div className="space-y-5">
          {FAQ_ITEMS.map((item, i) => (
            <details
              key={i}
              className="group rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 open:border-emerald-300 dark:open:border-emerald-700 transition-colors"
            >
              <summary className="flex items-center justify-between gap-3 cursor-pointer list-none [&::-webkit-details-marker]:hidden p-5 font-semibold text-slate-800 dark:text-slate-100">
                <span>{item.q}</span>
                <span
                  className="shrink-0 text-slate-400 transition-transform duration-200 group-open:rotate-180"
                  aria-hidden="true"
                >
                  ▾
                </span>
              </summary>
              <p className="px-5 pb-5 -mt-1 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="max-w-2xl mx-auto px-4 pb-24 text-center">
        <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-blue-600 p-10 text-white">
          <h2 className="text-2xl font-bold mb-3">Start understanding your climate risk today</h2>
          <p className="text-emerald-100 mb-6 text-sm">
            No sign-up required. Enter any location in Austria and get your score in seconds.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/dashboard?plan=basic"
              className="inline-block bg-white/20 hover:bg-white/30 text-white font-semibold px-7 py-3 rounded-xl transition-colors border border-white/30"
            >
              Open Basic (free) →
            </Link>
            <Link
              href="/coming-soon?plan=pro"
              className="inline-block bg-white text-emerald-700 font-bold px-7 py-3 rounded-xl hover:bg-emerald-50 transition-colors"
            >
              Open Pro dashboard →
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
