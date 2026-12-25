import { checkPassword } from "@/lib/crypto";
import { db } from "@/lib/db";
import { deleteAccount } from "@/lib/filings";
import { forUser, UserError } from "@/lib/http";
import { DeleteAccountInput } from "@/lib/inputs";
import { allow } from "@/lib/ratelimit";

export const DELETE = (req: Request) =>
  forUser(async (userId) => {
    const input = DeleteAccountInput.safeParse(await req.json().catch(() => null));
    if (!input.success) throw new UserError(input.error.issues[0].message);
    if (!(await allow(`delete-account:${userId}`, 10, 15 * 60_000))) throw new UserError("Too many tries. Wait 15 minutes.", 429);
    const { confirm } = input.data;
    const user = await db().orm.public.User.where({ id: userId }).firstOrThrow();
    // Accounts that only use Google have no password to ask for.
    if (user.passwordHash === null) {
      if (confirm.trim().toLowerCase() !== user.email) throw new UserError("That isn't the email address of this account.", 403);
    } else if (!(await checkPassword(confirm, user.passwordHash))) throw new UserError("That password isn't right.", 403);
    await deleteAccount(userId);
  });
