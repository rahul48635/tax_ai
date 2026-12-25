export interface Passage {
  id: string;
  title: string;
  text: string;
  source: string;
  url: string;
}

const DEPARTMENT = "Income Tax Department help";
const portal = "https://www.incometax.gov.in/iec/foportal/help";

/** Short rule notes for AY 2026-27, written for this app. Review them every year. */
export const PASSAGES: Passage[] = [
  { id: "default-regime", title: "The new regime is the default", source: DEPARTMENT, url: `${portal}/individual/return-applicable-1`,
    text: "The new tax regime applies unless you choose the old one. A salaried person without business income can choose between the old and new regime each year, in the return itself." },
  { id: "late-old-regime", title: "Old regime needs an on-time return", source: "ClearTax guide to late returns", url: "https://cleartax.in/s/late-tax-return",
    text: "The old regime can be chosen only in a return filed by the due date, 31 July 2026 for ITR-1. A late or belated return is taxed under the new regime." },
  { id: "new-slabs", title: "New regime tax rates", source: DEPARTMENT, url: `${portal}/individual/return-applicable-1`,
    text: "New regime rates: nothing up to ₹4,00,000, then 5% to ₹8,00,000, 10% to ₹12,00,000, 15% to ₹16,00,000, 20% to ₹20,00,000, 25% to ₹24,00,000 and 30% above that. Health and education cess of 4% is added." },
  { id: "old-slabs", title: "Old regime tax rates", source: DEPARTMENT, url: `${portal}/individual/return-applicable-1`,
    text: "Old regime rates below age 60: nothing up to ₹2,50,000, 5% to ₹5,00,000, 20% to ₹10,00,000 and 30% above. The tax-free limit is ₹3,00,000 from age 60 and ₹5,00,000 from age 80. Cess of 4% is added." },
  { id: "rebate", title: "Section 87A rebate", source: DEPARTMENT, url: `${portal}/individual/return-applicable-1`,
    text: "Section 87A rebate removes the tax when taxable income is up to ₹12,00,000 (12 lakh) in the new regime (rebate up to ₹60,000) or up to ₹5,00,000 in the old regime (rebate up to ₹12,500). Just above ₹12,00,000 in the new regime, marginal relief limits the tax to the income above that limit." },
  { id: "standard-deduction", title: "Standard deduction", source: "ClearTax tax slab guide", url: "https://cleartax.in/guide/taxes/",
    text: "The standard deduction from salary or pension is ₹75,000 in the new regime and ₹50,000 in the old regime. No proof is needed." },
  { id: "80c", title: "Section 80C", source: DEPARTMENT, url: `${portal}/individual/return-applicable-1`,
    text: "Section 80C covers provident fund, PPF, ELSS funds, life insurance premiums, tuition fees and home loan principal, up to ₹1,50,000 in total. It counts only in the old regime." },
  { id: "80d", title: "Section 80D health insurance", source: DEPARTMENT, url: `${portal}/individual/return-applicable-1`,
    text: "Section 80D covers health insurance premiums for you, your spouse and children up to ₹25,000, or ₹50,000 if a senior citizen is covered. Cover for parents has a separate limit. It counts only in the old regime." },
  { id: "nps", title: "National Pension System (NPS)", source: DEPARTMENT, url: `${portal}/individual/return-applicable-1`,
    text: "Your own extra NPS contribution, section 80CCD(1B), is allowed up to ₹50,000 in the old regime only. Your employer's NPS contribution, section 80CCD(2), is allowed in both regimes, within a percentage of salary." },
  { id: "hra", title: "House rent allowance (HRA)", source: "ClearTax tax slab guide", url: "https://cleartax.in/guide/taxes/",
    text: "The exempt part of house rent allowance (HRA) for rent you pay reduces salary income only in the old regime. In the new regime the whole allowance is taxed." },
  { id: "home-loan", title: "Home loan interest", source: DEPARTMENT, url: `${portal}/individual/return-applicable-1`,
    text: "Interest on a loan for a house you live in is allowed up to ₹2,00,000 in the old regime. The new regime does not allow it for a self-occupied house." },
  { id: "interest", title: "Savings and deposit interest", source: DEPARTMENT, url: `${portal}/individual/return-applicable-1`,
    text: "Interest from savings accounts, fixed deposits (FD) and recurring deposits is taxable. In the old regime, section 80TTA allows up to ₹10,000 of savings interest below age 60, and section 80TTB allows up to ₹50,000 of savings and deposit interest from age 60." },
  { id: "itr1", title: "Who can use ITR-1", source: "Income Tax Department ITR-1 FAQ", url: `${portal}/all-topics/e-filing-services/ITR1-FAQ`,
    text: "ITR-1 is for resident individuals with total income up to ₹50 lakh from salary or pension, up to two house properties and other sources such as interest. Business income, foreign assets and most capital gains need another form." },
  { id: "late-fee", title: "Late filing fee", source: "ClearTax guide to late returns", url: "https://cleartax.in/s/late-tax-return",
    text: "A return filed after the due date has a late fee under section 234F: ₹1,000 if total income is up to ₹5,00,000, otherwise ₹5,000. A belated return for AY 2026-27 can be filed until 31 December 2026. Interest may also apply to unpaid tax." },
  { id: "ais", title: "AIS and Form 26AS", source: "Income Tax Department: AIS", url: "https://incometaxindia.gov.in/annual-information-statement",
    text: "The Annual Information Statement (AIS) lists salary, interest, dividends and other transactions reported under your PAN. Form 26AS shows tax deducted (TDS) and tax paid. Compare both with Form 16 before filing, because a mismatch can delay a refund." },
  { id: "everify", title: "E-verification", source: DEPARTMENT, url: `${portal}/how-to-e-verify-your-e-filing-return`,
    text: "A return is complete only after you verify it, for example with an Aadhaar OTP or net banking. An unverified return is treated as not filed." },
];
