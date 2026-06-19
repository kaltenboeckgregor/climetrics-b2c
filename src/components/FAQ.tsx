"use client";

import { useState } from "react";
import { useTranslation } from "@/lib/i18n";

type QA = { q: string; a: string };

// ---------------------------------------------------------------------------
// Content
// ---------------------------------------------------------------------------

const FAQS: QA[] = [
  {
    q: "What is Climenario?",
    a: "Climenario is a climate risk platform that helps you understand how future climate change may affect specific locations in Austria. It turns official Austrian climate projections into a clear, easy-to-read Resilience Score. No scientific background is needed — just enter a location and get your results in seconds. Our goal is to make climate risk visible and actionable for everyone.",
  },
  {
    q: "What does the Resilience Score mean?",
    a: "The Resilience Score is a number from 0 to 100 that summarises how exposed a location is to projected climate risks. A score near 100 means strong resilience — fewer or less severe future impacts. A score below 35 signals high risk; above 75 suggests strong resilience. Use it to compare locations, scenarios, and time periods side by side.",
  },
  {
    q: "How is the Resilience Score calculated?",
    a: "The score combines three climate hazards — heat, extreme rain, and drought — into a single value from 0 to 100 (higher = more resilient). Each hazard is turned into its own sub-score and then merged by our scoring engine, with heat treated as Austria’s most significant climate risk. Wind is not currently included — Austria-wide wind projections are not yet reliable enough. Locations inside a mapped flood zone receive a cap reflecting that structural risk.",
  },
  {
    q: "What climate hazards are included?",
    a: "The platform covers three hazards: heat (heatwaves, hot days, warm nights), extreme rain (intense and prolonged rainfall), and drought (extended dry periods, reduced soil moisture — intensity only, see below). Flood risk from official Austrian flood zone maps (HORA) is factored in as a cap on the final score, not as a hazard. Wind is not included — Austria-wide wind projections are not yet reliable enough. More hazards may be added in future updates.",
  },
  {
    q: "What is the difference between a weather forecast and a climate projection?",
    a: "A weather forecast tells you what to expect over the next few days based on current atmospheric conditions. A climate projection describes long-term statistical trends over decades — for example, how many heat days per year a location may see at a given level of global warming. Climenario provides climate projections, not forecasts. Results show the likely direction of change over time, not conditions for a specific future date.",
  },
  {
    q: "What are the SSP emissions scenarios and how do they relate to the score?",
    a: "We don't tie the score to a fixed calendar year. Instead we use global warming levels: your chosen year and emissions scenario (SSP1-2.6 low, SSP2-4.5 moderate, SSP5-8.5 high) are translated into how much warmer the world is expected to be at that point (e.g. about +2 °C), and the score is interpolated between the official AAR2 climate states for that warming level. Emissions scenarios matter because they change how fast we reach a given warming level — not because they map to one fixed year.",
  },
  {
    q: "Why do scores look different across scenarios?",
    a: "Higher emissions lead to more warming, which intensifies every climate hazard. Under SSP1-2.6, the world reaches lower warming levels more slowly, so resilience scores remain higher for the same future year. Under SSP5-8.5, the same year corresponds to a higher warming level, so heat, drought, and extreme rainfall all increase more, lowering the score. The gap between scenarios widens the further into the future you look.",
  },
  {
    q: "What does 'High Risk' mean for my location?",
    a: "High Risk means the location is projected to face above-average climate impacts for Austria — frequent heatwaves, prolonged droughts, or elevated rainfall intensity. It does not mean the location is unsafe or uninhabitable today. It signals that conditions are likely to worsen more than average as warming increases. The score breakdown shows exactly which hazard is driving the elevated risk.",
  },
  {
    q: "What does 'today' and 'end of century' mean?",
    a: "'Today' reflects the present-day climate at roughly +1.3 °C of global warming and does not depend on the emissions scenario — pathways only diverge in the future. Future years and the 'end of century' option are translated into an expected warming level for the chosen scenario, and the score is interpolated between official AAR2 climate states for that level — not read off a fixed calendar window. Think of the year/scenario picker as a way to choose a warming level, not an exact date.",
  },
  {
    q: "How accurate are the climate projections?",
    a: "The score is built on ÖKS15 / AAR2-CCIP, the official Austrian climate-change projections at 1 km resolution — bias-corrected and prepared by GeoSphere Austria for the Austrian Assessment Report (AAR2). We do not run our own global climate models. Like all climate projections, these describe plausible future climates, not forecasts; we therefore show the score as a band, not a single exact number. Projections are more reliable for the direction of change (more heat days, longer droughts) than for precise values.",
  },
  {
    q: "Why is my score capped due to flood risk?",
    a: "Some locations fall within official HORA flood hazard zones. HORA is a nationwide overview model that maps how often a river reach is statistically expected to flood — HQ30 roughly once every 30 years, HQ100 roughly once every 100 years, HQ300 roughly once every 300 years (the more frequent the modelled flooding, the more severe the zone). These are zone classifications for the river reach, not a probability or water level for your specific building, and not a substitute for an official hazard-zone plan (Gefahrenzonenplan). When a location lies in such a zone, the Resilience Score is capped at 30 (HQ30), 50 (HQ100), or 75 (HQ300) respectively.",
  },
  {
    q: "What are adaptation priorities?",
    a: "The adaptation priorities section ranks climate hazards by their impact on your location's risk. If heat is the dominant driver, it appears at the top. This helps you focus on the risks most worth addressing — through better insulation, shade infrastructure, urban greening, water retention, or insurance review. The list updates automatically when you switch scenarios or time windows.",
  },
  {
    q: "Can the score change over time?",
    a: "Yes — scores may change as we update to newer datasets, improve the scoring methodology, or add new hazards. Significant updates will always be communicated clearly. The score reflects the best available scientific data at the time of calculation. It is a model-based estimate, not a fixed or legally binding value.",
  },
  {
    q: "Who is this platform for?",
    a: "Climenario is for anyone who wants to understand climate risk at a specific location in Austria. This includes property owners, real estate developers and investors, local planners, and individuals curious about how climate change may affect where they live or work. No technical knowledge is needed — the dashboard is built to be accessible to everyone.",
  },
  {
    q: "Is the platform free to use?",
    a: "Yes — the core features are completely free with no account or sign-up required. Enter any location in Austria and instantly get a Resilience Score, risk breakdown, and scenario comparison. All paid plans use the exact same ÖKS15 / AAR2-CCIP climate data (1 km resolution) and the same scoring formula — they differ only in features such as number of locations, PDF/API export, uncertainty analysis, and report tools. See the pricing page for details.",
  },
  {
    q: "Does drought cover how often droughts happen?",
    a: "Not yet. Drought reflects intensity (how dry it gets, via the SPEI index and the length of dry spells) — how often droughts occur is not yet part of the score. We plan to add drought frequency in a future update.",
  },
];

// ---------------------------------------------------------------------------
// Split into two interleaved columns for balanced heights on desktop
// Column A: indices 0, 2, 4, 6, 8, 10, 12, 14  (even)
// Column B: indices 1, 3, 5, 7, 9, 11, 13, 15  (odd)
// ---------------------------------------------------------------------------
const COL_A = FAQS.map((item, i) => ({ item, globalIdx: i })).filter(
  ({ globalIdx }) => globalIdx % 2 === 0
);
const COL_B = FAQS.map((item, i) => ({ item, globalIdx: i })).filter(
  ({ globalIdx }) => globalIdx % 2 !== 0
);

// ---------------------------------------------------------------------------
// Sub-component
// ---------------------------------------------------------------------------
function FaqItem({
  item,
  globalIdx,
  open,
  onToggle,
}: {
  item: QA;
  globalIdx: number;
  open: number | null;
  onToggle: (idx: number) => void;
}) {
  const isOpen = open === globalIdx;
  return (
    <div className="border border-slate-200 rounded-xl bg-white shadow-sm overflow-hidden">
      <button
        className="w-full text-left px-5 py-4 flex justify-between items-start gap-3 hover:bg-slate-50 transition-colors"
        onClick={() => onToggle(globalIdx)}
        aria-expanded={isOpen}
      >
        <span className="font-semibold text-slate-800 text-sm leading-snug">
          {item.q}
        </span>
        <span
          className="text-slate-400 text-lg leading-none shrink-0 mt-0.5 select-none"
          aria-hidden="true"
        >
          {isOpen ? "−" : "+"}
        </span>
      </button>
      {isOpen && (
        <div className="px-5 pb-5 pt-0">
          <p className="text-slate-600 text-sm leading-relaxed">{item.a}</p>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------
export default function FAQ() {
  const { t } = useTranslation();
  const [open, setOpen] = useState<number | null>(null);

  const toggle = (idx: number) => setOpen(open === idx ? null : idx);

  return (
    <section id="faq" className="mx-auto max-w-5xl px-4 py-16">
      <h2 className="text-2xl font-bold mb-8 text-center">{t("faq.heading")}</h2>

      {/* Two-column grid on md+, single column on mobile */}
      <div className="faq-grid">
        {/* Column A — even-indexed items */}
        <div className="space-y-4">
          {COL_A.map(({ item, globalIdx }) => (
            <FaqItem
              key={globalIdx}
              item={item}
              globalIdx={globalIdx}
              open={open}
              onToggle={toggle}
            />
          ))}
        </div>

        {/* Column B — odd-indexed items */}
        <div className="space-y-4">
          {COL_B.map(({ item, globalIdx }) => (
            <FaqItem
              key={globalIdx}
              item={item}
              globalIdx={globalIdx}
              open={open}
              onToggle={toggle}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
