import "./globals.css";
import type { Metadata } from "next";
import Footer from "@/components/Footer";
import ThemeClient from "@/components/ThemeClient";

export const metadata: Metadata = {
  title: "Climenario",
  description: "Climate risk analytics for Austria — free Resilience Score for any location.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ThemeClient />
        {children}
        <Footer />
      </body>
    </html>
  );
}
