// Creates made-up documents for demos and tests. No real person's data.
import { mkdirSync, writeFileSync } from "node:fs";
import { PDFDocument, StandardFonts } from "pdf-lib";

const samples = {
  "sample-form16.pdf": [
    "FORM NO. 16 (SAMPLE - NOT A REAL CERTIFICATE)", "Employer: Example Software Private Limited",
    "Employee: Asha Example   PAN: ABCPE1234F", "Financial year 2025-26", "",
    "Gross salary under section 17: 14,50,000.00", "Allowances exempt under section 10: 1,20,000.00",
    "Tax on employment under section 16(iii): 2,400.00", "Deduction under section 80C: 1,50,000.00",
    "Employer contribution under section 80CCD(2): 60,000.00", "Total tax deducted at source: 84,000.00",
  ],
  "sample-ais.pdf": [
    "ANNUAL INFORMATION STATEMENT (SAMPLE)", "Name: Asha Example   PAN: ABCPE1234F", "Financial year 2025-26", "",
    "Gross salary reported by employer: 14,50,000", "Interest from savings account: 8,400",
    "Interest from deposit accounts: 22,000", "Dividend received: 3,100", "Total tax deducted at source: 86,200",
  ],
  "sample-26as.pdf": [
    "FORM 26AS (SAMPLE)", "Name: Asha Example   PAN: ABCPE1234F", "Financial year 2025-26", "",
    "Total tax deducted at source: 86,200",
  ],
  "sample-health-insurance.pdf": [
    "HEALTH INSURANCE PREMIUM CERTIFICATE (SAMPLE)", "Policyholder: Asha Example", "Financial year 2025-26", "",
    "Premium eligible under section 80D: 18,000",
  ],
};
mkdirSync("samples", { recursive: true });
for (const [name, lines] of Object.entries(samples)) {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const page = pdf.addPage([595, 842]);
  lines.forEach((line, i) => page.drawText(line, { x: 50, y: 780 - i * 26, size: 12, font }));
  writeFileSync(`samples/${name}`, await pdf.save());
}
console.log("Samples written to samples/");
