import type { Metadata } from "next";
import { DocsView } from "@/components/DocsView";
import { Footer } from "@/components/Footer";
import { HeaderView } from "@/components/Header";
import { currentUserId } from "@/lib/auth";

export const metadata: Metadata = { title: "TaxAI API docs" };

export default async function DocsPage() {
  const signedIn = Boolean(await currentUserId());
  return (
    <>
      <HeaderView signedIn={signedIn} />
      <DocsView signedIn={signedIn} />
      <Footer />
    </>
  );
}
