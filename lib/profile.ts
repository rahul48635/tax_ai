import { z } from "zod";
import { decrypt, encrypt } from "./crypto";
import { db } from "./db";
import { SITUATIONS, type Situation } from "./tax/fields";

const situations = Object.keys(SITUATIONS) as [Situation, ...Situation[]];

export const ProfileInput = z.object({
  fullName: z.string().trim().min(2, "Enter your name as it appears on your PAN card.").max(120),
  pan: z.string().trim().toUpperCase().regex(/^[A-Z]{3}P[A-Z]\d{4}[A-Z]$/, "Enter an individual's PAN, like ABCPE1234F."),
  dob: z.iso.date("Enter your date of birth.").refine((d) => d > "1900-01-01" && d < new Date().toISOString().slice(0, 10), "Enter your date of birth."),
  address: z.string().trim().min(10, "Enter your full address with PIN code.").max(400),
  bankAccount: z.string().trim().regex(/^\d{9,18}$/, "Enter the account number, 9 to 18 digits."),
  ifsc: z.string().trim().toUpperCase().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Enter the 11-character IFSC, like HDFC0001234."),
  situations: z.array(z.enum(situations)).max(situations.length),
});
export type ProfileData = z.infer<typeof ProfileInput>;

export async function getProfile(userId: string): Promise<ProfileData | null> {
  const p = await db().orm.public.Profile.where({ userId }).first();
  if (!p) return null;
  return {
    fullName: p.fullName,
    pan: decrypt(p.panEnc, `${userId}:pan`),
    dob: decrypt(p.dobEnc, `${userId}:dob`),
    address: decrypt(p.addressEnc, `${userId}:address`),
    bankAccount: decrypt(p.bankAccountEnc, `${userId}:bank`),
    ifsc: p.ifsc,
    situations: p.situations as Situation[],
  };
}

export async function saveProfile(userId: string, p: ProfileData) {
  const data = {
    fullName: p.fullName,
    panEnc: encrypt(p.pan, `${userId}:pan`),
    dobEnc: encrypt(p.dob, `${userId}:dob`),
    addressEnc: encrypt(p.address, `${userId}:address`),
    bankAccountEnc: encrypt(p.bankAccount, `${userId}:bank`),
    ifsc: p.ifsc,
    situations: p.situations,
  };
  await db().orm.public.Profile.upsert({ create: { userId, ...data }, update: data });
}
