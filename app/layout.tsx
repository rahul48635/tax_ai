import type { Metadata, Viewport } from "next";
import "@fontsource-variable/anek-latin/wdth.css";
import { LessMotion } from "@/components/ui/LessMotion";
import "./globals.css";

export const metadata: Metadata = {
  title: "TaxAI: your income tax return, prepared for your approval",
  description: "Upload your tax documents, compare the old and new regimes, and approve every step.",
};
export const viewport: Viewport = { themeColor: "#000000", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body><LessMotion>{children}</LessMotion></body>
    </html>
  );
}
