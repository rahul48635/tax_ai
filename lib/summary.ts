import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { Receipt } from "./portal";
import type { ReturnForm } from "./tax/form";

/** The standard PDF fonts cover Latin text only, so other characters become "?". */
const safe = (s: string) => s.replace(/•/g, "x").replace(/[^\x20-\x7E]/g, "?");
const money = (n: number) => `${n < 0 ? "-" : ""}Rs ${Math.abs(n).toLocaleString("en-IN")}`;

export async function summaryPdf(form: ReturnForm, receipt: Receipt) {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  let page = pdf.addPage([595, 842]);
  let y = 790;
  const row = (left: string, right = "", strong = false, size = 10.5) => {
    if (y < 60) {
      page = pdf.addPage([595, 842]);
      y = 790;
    }
    const f = strong ? bold : font;
    const color = rgb(0.1, 0.15, 0.35);
    page.drawText(safe(left).slice(0, 85), { x: 50, y, size, font: f, color });
    if (right) page.drawText(right, { x: 545 - f.widthOfTextAtSize(right, size), y, size, font: f, color });
    y -= size + 7;
  };
  row("Income tax return summary", "", true, 18);
  row(`${form.form}, assessment year ${form.assessmentYear}, ${form.regime} regime`);
  row("Practice submission. This return has NOT been sent to the Income Tax Department.", "", true);
  y -= 8;
  row("Reference", receipt.ackNumber);
  row("Submitted", new Date(receipt.submittedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }));
  row("Name", safe(form.taxpayer.fullName));
  row("PAN", safe(form.taxpayer.pan));
  for (const section of form.sections) {
    y -= 10;
    row(section.title, "", true, 12);
    for (const line of section.lines) row(line.label, money(line.amount));
  }
  y -= 10;
  row(form.balance > 0 ? "Tax to pay" : "Refund due", money(Math.abs(form.balance)), true, 13);
  row("Interest under sections 234A, 234B and 234C is not included.", "", false, 9);
  return pdf.save();
}
