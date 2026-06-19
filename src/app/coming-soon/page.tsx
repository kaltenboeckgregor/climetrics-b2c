import Link from "next/link";
import Header from "@/components/Header";
import {
  Sparkles, Clock, TrendingUp, Layers, FileText, MapPin, Bell,
  BarChart3, Activity, Gauge, ShieldCheck, ArrowRight, Check,
} from "lucide-react";

type Hook = { icon: React.ComponentType<{ className?: string }>; title: string; text: string };

type PlanConf = {
  name: string;
  price: string;
  tagline: string;
  hooks: Hook[];
};

const PLANS: Record<string, PlanConf> = {
  pro: {
    name: "Pro",
    price: "€9 / month",
    tagline:
      "A richer read on the same score — how confident the models are, how the risk moves over time, and what really drives it.",
    hooks: [
      { icon: Gauge, title: "Uncertainty bands", text: "See how strongly the climate models agree on each hazard — not just a number, but how sure it is." },
      { icon: TrendingUp, title: "Trend curves to 2100", text: "Watch heat, rain and drought evolve decade by decade for your location." },
      { icon: Activity, title: "Compound events", text: "Detect hot-and-dry days that hit harder together than either hazard alone." },
      { icon: BarChart3, title: "Baseline vs. today", text: "Quantify exactly how much the risk changes from the present climate." },
      { icon: MapPin, title: "More saved locations", text: "Keep every property you care about in one place." },
      { icon: Bell, title: "Update alerts", text: "Get notified when data or scenarios are refreshed." },
    ],
  },
  ultra: {
    name: "Ultra",
    price: "€29 / month",
    tagline:
      "Everything in Pro, built for portfolios — compare scenarios side by side, export reports, and plan concrete adaptation.",
    hooks: [
      { icon: Layers, title: "Multi-location portfolios", text: "Score and rank dozens of sites at once in a single view." },
      { icon: FileText, title: "PDF risk reports", text: "Branded, shareable one-pagers per location — ready for clients or files." },
      { icon: BarChart3, title: "Full scenario comparison", text: "SSP1-2.6 vs 2-4.5 vs 5-8.5 side by side, across every time window." },
      { icon: ShieldCheck, title: "Adaptation & funding", text: "Concrete measures, their effect on the score, and eligible Austrian subsidies." },
      { icon: TrendingUp, title: "Batch lookups", text: "Upload a list of addresses and get scores back in one go." },
      { icon: Gauge, title: "Everything in Pro", text: "Uncertainty bands, trends, compound events and baselines included." },
    ],
  },
};

export default async function ComingSoonPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const { plan } = await searchParams;
  const conf = (plan && PLANS[plan.toLowerCase()]) || PLANS.pro;

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Header />

      <section className="max-w-3xl mx-auto px-4 pt-20 pb-10 text-center">
        <div className="inline-flex items-center gap-2 mb-5 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 text-xs font-semibold uppercase tracking-wide">
          <Sparkles className="w-3.5 h-3.5" /> Coming soon
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight mb-4">
          Climenario <span className="text-emerald-600 dark:text-emerald-400">{conf.name}</span> is on the way
        </h1>
        <p className="text-lg text-slate-500 dark:text-slate-400 max-w-2xl mx-auto">
          {conf.tagline}
        </p>
        <div className="mt-4 inline-flex items-center gap-2 text-sm text-slate-400">
          <Clock className="w-4 h-4" /> Planned price {conf.price} · same ÖKS15 / AAR2-CCIP data &amp; score as the free version
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 pb-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
          {conf.hooks.map((h) => {
            const Icon = h.icon;
            return (
              <div
                key={h.title}
                className="h-full flex flex-col rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center mb-3">
                  <Icon className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <p className="font-semibold text-slate-800 dark:text-slate-100 mb-1">{h.title}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{h.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="max-w-2xl mx-auto px-4 pb-24 text-center">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-8">
          <p className="text-slate-600 dark:text-slate-300 mb-1 font-semibold flex items-center justify-center gap-2">
            <Check className="w-4 h-4 text-emerald-500" /> The full score is already free
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
            While we build {conf.name}, you can already check any location in Austria with the free Basic version — same data, same score.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/dashboard?plan=basic"
              className="inline-flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold px-7 py-3 rounded-xl transition-colors"
            >
              Try the free version <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/pricing"
              className="inline-flex items-center justify-center bg-transparent border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold px-7 py-3 rounded-xl transition-colors"
            >
              Back to pricing
            </Link>
          </div>
          <p className="mt-5 text-xs text-slate-400">
            Want early access? Reach out via the Enterprise contact on the pricing page.
          </p>
        </div>
      </section>
    </main>
  );
}
