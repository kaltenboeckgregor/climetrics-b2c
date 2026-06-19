// src/app/page.tsx
import Header from "@/components/Header";
import FAQ from "@/components/FAQ";
import LandingScrollFlow from "@/components/LandingScrollFlow";

export const dynamic = "force-dynamic";

export default function MarketingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-[var(--brand-cloud)] text-[var(--brand-graphite)]">
      <Header />
      <LandingScrollFlow />
      <FAQ />
    </div>
  );
}
