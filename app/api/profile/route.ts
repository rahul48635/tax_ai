import { forUser, UserError } from "@/lib/http";
import { discardFiling, currentFiling } from "@/lib/filings";
import { ProfileInput, saveProfile } from "@/lib/profile";

export const PUT = (req: Request) =>
  forUser(async (userId) => {
    const input = ProfileInput.safeParse(await req.json().catch(() => null));
    if (!input.success) throw new UserError(input.error.issues[0].message);
    if ((await currentFiling(userId))?.status === "submitted")
      throw new UserError("This return is already submitted, so its details can't change.", 409);
    await saveProfile(userId, input.data);
    await discardFiling(userId); // its figures were based on the old details
  });
