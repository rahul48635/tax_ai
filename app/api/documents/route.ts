import { encrypt } from "@/lib/crypto";
import { db } from "@/lib/db";
import { likelyPasswords, MAX_FILE_BYTES, readText } from "@/lib/documents";
import { countDocuments, currentFiling, discardFiling } from "@/lib/filings";
import { forUser, UserError } from "@/lib/http";
import { getProfile } from "@/lib/profile";
import { DOCUMENT_KINDS, type DocumentKind } from "@/lib/tax/fields";

const MAX_DOCUMENTS = 12;

async function assertOpen(userId: string) {
  const status = (await currentFiling(userId))?.status;
  if (status === "submitted") throw new UserError("This return is already submitted.", 409);
  if (status === "reading" || status === "working") throw new UserError("Wait for the current step to finish.", 409);
}

export const POST = (req: Request) =>
  forUser(async (userId) => {
    if (Number(req.headers.get("content-length") ?? 0) > MAX_FILE_BYTES + 100_000)
      throw new UserError("Files can be up to 10 MB.", 413);
    const profile = await getProfile(userId);
    if (!profile) throw new UserError("Complete your details first.");
    await assertOpen(userId);
    const form = await req.formData().catch(() => null);
    const file = form?.get("file");
    const kind = String(form?.get("kind"));
    if (!(file instanceof File) || !file.size) throw new UserError("Choose a file.");
    if (file.size > MAX_FILE_BYTES) throw new UserError("Files can be up to 10 MB.", 413);
    if (!(kind in DOCUMENT_KINDS)) throw new UserError("Choose what kind of document this is.");
    if ((await countDocuments(userId)) >= MAX_DOCUMENTS)
      throw new UserError(`You can add up to ${MAX_DOCUMENTS} documents.`);

    const password = String(form?.get("password") ?? "");
    const text = await readText(new Uint8Array(await file.arrayBuffer()), [
      ...(password ? [password] : []),
      ...likelyPasswords(profile.pan, profile.dob),
    ]);
    await db().orm.public.Document.create({
      userId,
      kind: kind as DocumentKind,
      fileName: file.name.slice(0, 150),
      textEnc: encrypt(text, `${userId}:document`),
    });
    await discardFiling(userId);
  });

export const DELETE = (req: Request) =>
  forUser(async (userId) => {
    await assertOpen(userId);
    const id = new URL(req.url).searchParams.get("id") ?? "";
    await db().orm.public.Document.where({ id, userId }).deleteAndCount();
    await discardFiling(userId);
  });
