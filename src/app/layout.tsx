import "./globals.css";
import type { Metadata } from "next";
import Footer from "@/components/Footer";
import ThemeClient from "@/components/ThemeClient";

export const metadata: Metadata = {
  title: "Climetrics",
  description: "Climate Daily Life – B2C Demo",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body>
        <ThemeClient />
        {children}
        <Footer />
      </body>
    </html>
  );
}
