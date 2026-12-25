import { z } from "zod";
import { hashPassword } from "@/lib/crypto";
import { db } from "@/lib/db";
import { errorResponse, UserError } from "@/lib/http";
import { allow } from "@/lib/ratelimit";

const Input = z.object({
  email: z.email("Enter a valid email address.").max(200),
  password: z.string().min(10, "Use at least 10 characters for your password.").max(200),
});

export async function POST(req: Request) {
  try {
    if (!allow("register", 30, 60_000)) throw new UserError("Too many sign-ups right now. Wait a minute.", 429);
    const input = Input.safeParse(await req.json().catch(() => null));
    if (!input.success) throw new UserError(input.error.issues[0].message);
    const passwordHash = await hashPassword(input.data.password);
    const added = await db().orm.public.User.createAndCount(
      [{ email: input.data.email.toLowerCase(), passwordHash }],
      { onConflict: "skip" },
    );
    if (!added) throw new UserError("This email already has an account. Sign in instead.", 409);
    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
