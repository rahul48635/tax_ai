import { errorResponse, UserError } from "@/lib/http";
import { PasswordInput, PasswordLinkInput } from "@/lib/inputs";
import { sendPasswordLink, setPassword } from "@/lib/password";
import { allow } from "@/lib/ratelimit";

export async function POST(req: Request) {
  try {
    const input = PasswordLinkInput.safeParse(await req.json().catch(() => null));
    if (!input.success) throw new UserError(input.error.issues[0].message);
    const { email } = input.data;
    if (!(await allow(`password-link:${email.toLowerCase()}`, 3, 15 * 60_000)))
      throw new UserError("We've already sent a few links to this address. Check your spam folder, or wait 15 minutes.", 429);
    if (!(await allow("password-link", 30, 60_000))) throw new UserError("Too many requests right now. Wait a minute.", 429);
    await sendPasswordLink(email);
    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(req: Request) {
  try {
    const input = PasswordInput.safeParse(await req.json().catch(() => null));
    if (!input.success) throw new UserError(input.error.issues[0].message);
    await setPassword(input.data.token, input.data.password);
    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
