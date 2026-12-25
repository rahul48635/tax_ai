import type { Metadata } from "next";
import "@fontsource-variable/anek-latin/wdth.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "TaxAI: your income tax return, prepared for your approval",
  description: "Upload your tax documents, compare the old and new regimes, and approve every step.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
