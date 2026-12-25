import { randomInt } from "node:crypto";
import { db } from "./db";
import type { ReturnForm } from "./tax/form";

export interface Receipt {
  ackNumber: string;
  submittedAt: string;
}
export interface TaxpayerIdentity {
  fullName: string;
  pan: string;
  dob: string;
  address: string;
  bankAccount: string;
  ifsc: string;
}

/**
 * Where an approved return goes. A real version needs registration as an e-Return
 * Intermediary (Type 2) with the Income Tax Department and its API credentials.
 * `filingId` is the idempotency key: submitting it twice must return the first receipt.
 */
export interface FilingPortal {
  submit(filingId: string, taxpayer: TaxpayerIdentity, form: ReturnForm): Promise<Receipt>;
}

/** Records a practice submission in our own database. Nothing leaves this app. */
export const practicePortal: FilingPortal = {
  async submit(filingId, taxpayer) {
    if (!/^[A-Z]{5}\d{4}[A-Z]$/.test(taxpayer.pan)) throw new Error("Invalid PAN");
    const submissions = db().orm.public.PracticeSubmission;
    await submissions.createAndCount(
      [{ filingId, ackNumber: `PRACTICE-${randomInt(1e11, 9e11)}` }],
      { onConflict: "skip" },
    );
    const row = await submissions.where({ filingId }).firstOrThrow();
    return { ackNumber: row.ackNumber, submittedAt: row.submittedAt.toISOString() };
  },
};
