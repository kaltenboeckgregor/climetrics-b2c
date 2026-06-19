// src/app/impressum/page.tsx
import Header from "@/components/Header";

export default function LegalNotice() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-[var(--brand-cloud)] text-[var(--brand-graphite)]">
      <Header />
      <main className="mx-auto max-w-3xl px-4 py-10 space-y-4">
        <h1 className="text-2xl font-bold">Legal Notice</h1>
        <p>Climenario (Prototype)</p>
        <p>Responsible: Your Name / Your Company</p>
        <p>Address: Example Street 1, 1010 Vienna, Austria</p>
        <p>Email: hello@example.com</p>
        <p>VAT ID: ATU12345678</p>
        <p className="text-sm text-slate-600">
          Content provided without warranty. The climate data used is based on scientific scenarios
          and does not represent precise point-specific weather forecasts.
        </p>
      </main>
    </div>
  );
}
