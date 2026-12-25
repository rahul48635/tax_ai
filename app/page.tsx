import { Footer } from "@/components/Footer";
import { HeaderView } from "@/components/Header";
import { Landing } from "@/components/home/Landing";
import { currentUserId } from "@/lib/auth";
import { redact } from "@/lib/documents";

const LETTER = [
  "Employee: Asha Example",
  "PAN: ABCPE1234F",
  "Phone: 98765 43210",
  "Email: asha@example.com",
  "Gross salary: 14,50,000.00",
  "Tax deducted at source: 84,000.00",
];

export default async function Home() {
  const signedIn = Boolean(await currentUserId());
  // The real thing: the same function that cleans your documents before the model sees them.
  const cleaned = LETTER.map((line) => redact(line, ["Asha Example"]));
  return (
    <>
      <HeaderView signedIn={signedIn} />
      <Landing start={signedIn ? "/filing" : "/signin?new=1"} before={LETTER} after={cleaned} />
      <Footer />
    </>
  );
}
