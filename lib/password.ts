import { decrypt, encrypt, hashPassword, signInStamp } from "./crypto";
import { db } from "./db";
import { requireEnv } from "./env";
import { UserError } from "./http";
import { sendMail } from "./mail";

// One emailed link does two jobs. It creates an account, which proves who owns the address before the
// account exists, and it replaces a forgotten password. Nothing about a link is saved: it carries a stamp
// of the account's password, so it stops working as soon as the password is set.

const VALID_FOR_MS = 60 * 60_000;
const CONTEXT = "password-link";
interface Link { email: string; stamp: string | null; expires: number }

const findUser = (email: string) => db().orm.public.User.where({ email }).first();

function open(token: string): Link | null {
  try {
    return JSON.parse(decrypt(Buffer.from(token, "base64url").toString("base64"), CONTEXT));
  } catch {
    return null; // cut short, changed, or never ours
  }
}

export async function sendPasswordLink(address: string) {
  const email = address.toLowerCase();
  const user = await findUser(email);
  const link: Link = { email, stamp: user && signInStamp(user), expires: Date.now() + VALID_FOR_MS };
  const token = Buffer.from(encrypt(JSON.stringify(link), CONTEXT), "base64").toString("base64url");
  // After the #, so the browser never sends it to a server and it stays out of logs.
  const url = `${new URL("/password", requireEnv("NEXTAUTH_URL"))}#${token}`;
  const end = "The link works once, for one hour. If you didn't ask for it, ignore this email and nothing changes.";
  // The page says the same thing either way. Only the owner of the address learns if it has an account.
  if (user)
    await sendMail(email, "Choose a new TaxAI password", `Choose a new password for your TaxAI account:\n\n${url}\n\n${end}`);
  else
    await sendMail(email, "Create your TaxAI account", `This address has no TaxAI account yet. Choose a password to create one:\n\n${url}\n\n${end}`);
}

export async function setPassword(token: string, password: string) {
  const used = new UserError("This link has expired or was already used. Ask for a new one.", 410);
  const link = open(token);
  if (!link || link.expires < Date.now()) throw used;
  const user = await findUser(link.email);
  if ((user && signInStamp(user)) !== link.stamp) throw used;

  const passwordHash = await hashPassword(password);
  const users = db().orm.public.User;
  // Checked again while saving, because the same link can be sent twice at once.
  const saved = user
    ? await users.where({ id: user.id })
        .where((u) => (user.passwordHash === null ? u.passwordHash.isNull() : u.passwordHash.eq(user.passwordHash)))
        .updateAndCount({ passwordHash })
    : await users.createAndCount([{ email: link.email, passwordHash }], { onConflict: "skip" });
  if (!saved) throw used;
}
