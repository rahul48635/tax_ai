import { UserError } from "./http";
import type { DocumentKind } from "./tax/fields";

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_TEXT = 150_000;

/** Passwords that the tax portal and TRACES put on downloaded files. */
export function likelyPasswords(pan: string, dob: string): string[] {
  const [y, m, d] = dob.split("-");
  const date = `${d}${m}${y}`;
  return [`${pan.toLowerCase()}${date}`, `${pan}${date}`, date, pan, pan.toLowerCase()];
}

export async function readText(bytes: Uint8Array, passwords: string[]): Promise<string> {
  let text: string;
  if (Buffer.from(bytes.subarray(0, 1024)).includes("%PDF-")) {
    text = await readPdf(bytes, passwords);
  } else {
    if (bytes.includes(0))
      throw new UserError("Upload a PDF or a text file. For AIS, choose the PDF download.");
    text = new TextDecoder().decode(bytes);
    // The portal's AIS JSON download is encrypted, so it arrives as one long unreadable string.
    if (!/\s/.test(text.trim().slice(0, 2000)) && text.length > 500)
      throw new UserError("This file is encrypted. Download the PDF version of your AIS instead.");
  }
  text = text.replace(/[ \t]+/g, " ").trim();
  if (text.length < 40)
    throw new UserError(
      "There is no readable text in this file. If it is a scan or photo, download the original PDF.",
    );
  if (text.length > MAX_TEXT) throw new UserError("This document is too long to read.");
  return text;
}

async function readPdf(bytes: Uint8Array, passwords: string[]): Promise<string> {
  const { extractText, getDocumentProxy } = await import("unpdf");
  for (const password of [undefined, ...passwords]) {
    try {
      // pdf.js takes ownership of the buffer, so each try needs its own copy.
      const pdf = await getDocumentProxy(bytes.slice(), { password });
      const { text } = await extractText(pdf, { mergePages: false });
      return text.join("\n");
    } catch (error) {
      if ((error as Error).name === "PasswordException") continue;
      throw new UserError("This PDF can't be opened. Download it again and retry.");
    }
  }
  throw new UserError(
    "This PDF is locked. Check the PAN and date of birth in your profile, or enter its password.",
  );
}

/** Removes personal identifiers before text leaves the server for the language model. */
export function redact(text: string, names: string[] = []): string {
  let out = text
    .replace(/\b[A-Z]{5}[ -]?\d{4}[ -]?[A-Z]\b/gi, "[PAN]")
    .replace(/\b\d{4}[ -]\d{4}[ -]\d{4}\b/g, "[ID]")
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[EMAIL]")
    .replace(/(?:\+91[ -]?)?\b[6-9]\d{4}[ -]?\d{5}\b/g, "[PHONE]")
    .replace(/\b\d{9,18}\b/g, "[ID]");
  for (const name of names.filter((n) => n.trim().length > 2)) {
    const pattern = name.trim().split(/\s+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    out = out.replace(new RegExp(pattern.join("\\s+"), "gi"), "[NAME]");
  }
  return out;
}

export interface SourceDocument {
  id: string;
  name: string;
  kind: DocumentKind;
  text: string;
}
