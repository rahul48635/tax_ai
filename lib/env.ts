export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set. See env.example.`);
  return value;
}

/** The date used for due-date rules. DEMO_FILING_DATE overrides it for demos. */
export function filingDate(): Date {
  const demo = process.env.DEMO_FILING_DATE;
  return demo ? new Date(`${demo}T12:00:00+05:30`) : new Date();
}
export const isDemoDate = () => Boolean(process.env.DEMO_FILING_DATE);
