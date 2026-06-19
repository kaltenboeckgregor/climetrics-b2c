"use client";

import Link from "next/link";
import {
  MapPin, Gauge, Wrench, Flame, CloudRain, Droplets, Waves, Sun, Leaf,
  ShieldCheck, Handshake, Banknote, Database,
} from "lucide-react";

// Static wrapper (kept as a no-op so section markup stays unchanged).
function Reveal({
  children,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return <div className={className}>{children}</div>;
}

// Static example score ring (no timers/observers -> page stays idle).
function ExampleScoreRing({ score }: { score: number }) {
  const size = 188;
  const strokeArc = 16;
  const r = (size - strokeArc) / 2;
  const c = 2 * Math.PI * r;
  const dash = ((100 - score) / 100) * c;
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
          <circle cx={size / 2} cy={size / 2} r={r} stroke="#e2e8f0" strokeWidth={12} fill="none" />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke="var(--brand-emerald)"
            strokeWidth={strokeArc}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={dash}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-extrabold tabular-nums text-[var(--brand-graphite)]">{score}</span>
          <span className="text-xs text-slate-400 tabular-nums">/100</span>
        </div>
      </div>
      <div className="text-xs font-medium uppercase tracking-widest text-slate-400">Vienna · example</div>
    </div>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div
        className="absolute inset-0 -z-10 opacity-30 pointer-events-none"
        style={{
          background:
            "radial-gradient(680px 340px at 12% 0%, var(--brand-cyan), transparent), radial-gradient(680px 340px at 92% 0%, var(--brand-emerald), transparent)",
        }}
      />
      <div className="mx-auto max-w-6xl px-6 py-10 md:py-14">
        <div className="grid md:grid-cols-2 gap-10 items-center">
          <div className="space-y-5">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full border border-[var(--brand-emerald)]/30 text-[var(--brand-emerald)] bg-[var(--brand-emerald)]/5">
              ÖKS15 / AAR2-CCIP · official Austrian climate data
            </span>
            <h1 className="text-4xl md:text-5xl font-extrabold leading-tight tracking-tight text-slate-900">
              Know your home&apos;s climate risk — and what to do about it.
            </h1>
            <p className="text-slate-600 text-lg max-w-xl">
              Enter any address in Austria and get a clear Resilience Score, the hazards behind it,
              and sensible next steps — built on official, free climate projections.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link href="/standortauswahl" className="btn btn-primary">
                Check your address
              </Link>
              <a href="#how-it-works" className="btn btn-quiet">
                See how it works
              </a>
            </div>
          </div>
          <div className="flex justify-center">
            <div className="card">
              <ExampleScoreRing score={65} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    { icon: MapPin, title: "Enter address", text: "Search any address or point on the map in Austria." },
    { icon: Gauge, title: "Get your score", text: "We turn official 1 km climate projections into one clear 0–100 score." },
    { icon: Wrench, title: "See measures & funding", text: "Get sensible adaptation ideas and a path to local providers and funding." },
  ];
  return (
    <section id="how-it-works" className="py-12 md:py-16 bg-white">
      <div className="mx-auto max-w-6xl px-6">
        <Reveal>
          <h2 className="text-2xl md:text-3xl font-bold text-center text-[var(--brand-graphite)]">How it works</h2>
        </Reveal>
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
          {steps.map((s, i) => {
            const Icon = s.icon;
            return (
              <Reveal key={s.title}>
                <div className="card h-full flex flex-col text-center">
                  <div className="mx-auto mb-3 w-12 h-12 rounded-full bg-[var(--brand-emerald)]/10 flex items-center justify-center">
                    <Icon className="w-6 h-6 text-[var(--brand-emerald)]" aria-hidden="true" />
                  </div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-1">Step {i + 1}</div>
                  <div className="font-semibold text-[var(--brand-graphite)] mb-1">{s.title}</div>
                  <p className="text-slate-600 text-sm">{s.text}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function WhatWeMeasure() {
  const hazards = [
    { icon: Flame, title: "Heat", text: "Heatwaves, hot days, and warm nights — the largest driver of risk." },
    { icon: CloudRain, title: "Heavy rain", text: "Intense and prolonged rainfall events." },
    { icon: Droplets, title: "Drought stress", text: "The intensity of dry spells — not how often droughts occur." },
  ];
  return (
    <section className="py-12 md:py-16">
      <div className="mx-auto max-w-6xl px-6">
        <Reveal className="max-w-2xl mx-auto text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-[var(--brand-graphite)]">What we measure</h2>
          <p className="mt-3 text-slate-600">
            Your score combines three climate hazards — heat, heavy rain, and drought stress — at
            1&nbsp;km resolution. If your address sits in an official flood zone, that caps the score.
          </p>
        </Reveal>
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-5 items-stretch">
          {hazards.map((h) => {
            const Icon = h.icon;
            return (
              <Reveal key={h.title}>
                <div className="card h-full flex flex-col">
                  <div className="mb-3 w-10 h-10 rounded-full bg-[var(--brand-cyan)]/10 flex items-center justify-center">
                    <Icon className="w-5 h-5 text-[var(--brand-cyan)]" aria-hidden="true" />
                  </div>
                  <div className="font-semibold text-[var(--brand-graphite)] mb-1">{h.title}</div>
                  <p className="text-slate-600 text-sm">{h.text}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
        <Reveal className="mt-5">
          <div className="card max-w-3xl mx-auto flex items-start gap-3 bg-[var(--brand-cloud)]">
            <Waves className="w-5 h-5 text-[var(--brand-graphite)] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-slate-600 text-sm">
              Flood is shown as a cap, not as a percentage. Drought reflects the intensity of dry
              spells, not how frequently they occur. Wind is not included.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function ResilienceScoreSection() {
  return (
    <section className="py-12 md:py-16 bg-white">
      <div className="mx-auto max-w-6xl px-6">
        <div className="grid md:grid-cols-2 gap-10 items-center">
          <Reveal>
            <h2 className="text-2xl md:text-3xl font-bold text-[var(--brand-graphite)]">Your resilience score</h2>
            <p className="mt-3 text-slate-600">
              One number from 0 to 100 showing how exposed a location is to heat, heavy rain, and
              drought stress, with flood as a cap when relevant. Higher is better.
            </p>
            <p className="mt-3 text-sm text-slate-500">
              The example shows Vienna at a moderate warming level — illustrative; your address gets its own score.
            </p>
          </Reveal>
          <Reveal className="flex justify-center">
            <div className="card">
              <ExampleScoreRing score={65} />
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function Measures() {
  const groups = [
    { icon: Sun, driver: "Heat", items: ["Exterior shading (blinds, awnings)", "Greening & shade trees nearby", "Heat pump for cooling & efficiency"] },
    { icon: CloudRain, driver: "Heavy rain", items: ["Backflow valve against sewer backup", "Rainwater harvesting / retention"] },
    { icon: Droplets, driver: "Drought", items: ["Cistern for water storage", "Smart irrigation systems"] },
  ];
  return (
    <section className="py-12 md:py-16">
      <div className="mx-auto max-w-6xl px-6">
        <Reveal className="max-w-2xl mx-auto text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-[var(--brand-graphite)]">Measures</h2>
          <p className="mt-3 text-slate-600">
            Common, sensible measures when a hazard is the main pressure — general ideas, not a
            personalised plan, and we don&apos;t claim a specific effect on your score.
          </p>
        </Reveal>
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-5 items-stretch">
          {groups.map((g) => {
            const Icon = g.icon;
            return (
              <Reveal key={g.driver}>
                <div className="card h-full flex flex-col">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-9 h-9 rounded-full bg-[var(--brand-emerald)]/10 flex items-center justify-center">
                      <Icon className="w-5 h-5 text-[var(--brand-emerald)]" aria-hidden="true" />
                    </div>
                    <div className="font-semibold text-[var(--brand-graphite)]">{g.driver}</div>
                  </div>
                  <ul className="space-y-2 text-sm text-slate-600 list-disc list-inside">
                    {g.items.map((it) => <li key={it}>{it}</li>)}
                  </ul>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function PreviewBadge() {
  return (
    <span className="inline-flex items-center text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 border border-amber-200">
      Illustrative preview — coming soon
    </span>
  );
}

function Marketplace() {
  const providers = [
    { name: "Example Installer", trade: "Shading & greening" },
    { name: "Sample Roofer", trade: "Rainwater systems" },
    { name: "Demo Heat Pump Co.", trade: "Cooling & efficiency" },
  ];
  return (
    <section className="py-12 md:py-16 bg-white">
      <div className="mx-auto max-w-6xl px-6">
        <Reveal className="max-w-2xl mx-auto text-center">
          <div className="flex justify-center mb-3"><PreviewBadge /></div>
          <h2 className="text-2xl md:text-3xl font-bold text-[var(--brand-graphite)]">Marketplace</h2>
          <p className="mt-3 text-slate-600">
            We&apos;re building a network of local providers and a funding navigator that points you
            to the right official programmes (e.g. KPC, your state&apos;s <i>Wohnbauförderung</i>).
          </p>
        </Reveal>
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-5 items-stretch">
          {providers.map((p) => (
            <Reveal key={p.name}>
              <div className="card h-full flex flex-col relative">
                <div className="absolute top-3 right-3"><PreviewBadge /></div>
                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center mb-3">
                  <Handshake className="w-5 h-5 text-slate-400" aria-hidden="true" />
                </div>
                <div className="font-semibold text-[var(--brand-graphite)] mb-1">{p.name}</div>
                <p className="text-slate-500 text-sm">{p.trade}</p>
                <p className="text-slate-400 text-xs mt-auto pt-3">Placeholder — not a real provider yet.</p>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal className="mt-6 max-w-3xl mx-auto">
          <div className="card bg-[var(--brand-cloud)] text-sm text-slate-600">
            <span className="font-semibold text-[var(--brand-graphite)]">Business model: </span>
            if you hire a provider through us, we may earn a commission. This never changes your
            climate score or which measures we show you.
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function GreenFinance() {
  return (
    <section className="py-10 md:py-12">
      <div className="mx-auto max-w-4xl px-6">
        <Reveal>
          <div className="card flex items-start gap-3">
            <Banknote className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="font-semibold text-[var(--brand-graphite)] text-sm">Climate risk and financing</div>
                <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200">Illustrative</span>
              </div>
              <p className="text-slate-600 text-sm">
                Climate risk is moving into finance: EU banking supervisors increasingly expect banks
                to factor climate risk into lending. Over time, a property&apos;s resilience may matter
                more for financing and value — we don&apos;t promise specific terms or a price effect today.
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function TrustData() {
  const items = [
    { icon: Database, text: "ÖKS15 / AAR2-CCIP, 1 km, all of Austria" },
    { icon: Waves, text: "HORA official flood hazard zones" },
    { icon: ShieldCheck, text: "Free to use, no account required" },
    { icon: Leaf, text: "Data licensed CC BY-SA 4.0" },
  ];
  return (
    <section className="py-12 md:py-16 bg-white">
      <div className="mx-auto max-w-6xl px-6">
        <Reveal className="text-center max-w-2xl mx-auto">
          <h2 className="text-2xl md:text-3xl font-bold text-[var(--brand-graphite)]">Built on official data</h2>
          <p className="mt-3 text-slate-600">
            Indicative climate resilience for a given warming level — not a survey of your specific
            building, and not an insurance or flood-depth assessment.
          </p>
        </Reveal>
        <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
          {items.map((it) => {
            const Icon = it.icon;
            return (
              <Reveal key={it.text}>
                <div className="card h-full flex items-start gap-3">
                  <Icon className="w-5 h-5 text-[var(--brand-emerald)] shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-sm text-slate-600">{it.text}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function FinalCTA() {
  return (
    <section className="py-14 md:py-16">
      <div className="mx-auto max-w-4xl px-6">
        <div className="card text-center bg-[var(--brand-emerald)]/5 border-[var(--brand-emerald)]/20">
          <h2 className="text-2xl md:text-3xl font-bold text-[var(--brand-graphite)]">Ready to see your address?</h2>
          <p className="mt-3 text-slate-600">It takes less than a minute — no account needed.</p>
          <div className="mt-6">
            <Link href="/standortauswahl" className="btn btn-primary">Check your address</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function LandingScrollFlow() {
  return (
    <>
      <Hero />
      <HowItWorks />
      <WhatWeMeasure />
      <ResilienceScoreSection />
      <Measures />
      <Marketplace />
      <GreenFinance />
      <TrustData />
      <FinalCTA />
    </>
  );
}
