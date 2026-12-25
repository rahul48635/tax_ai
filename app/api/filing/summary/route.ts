import { requireUser } from "@/lib/auth";
import { loadFiling } from "@/lib/filings";
import { summaryPdf } from "@/lib/summary";

export async function GET() {
  const { filing, state } = await loadFiling(await requireUser());
  if (!filing || filing.status !== "submitted" || !state?.form || !state.receipt)
    return new Response("Submit your return first.", { status: 404 });
  const pdf = await summaryPdf(state.form, state.receipt);
  return new Response(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="tax-summary-${state.form.assessmentYear}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
