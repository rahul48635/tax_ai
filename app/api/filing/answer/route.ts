import { answerStop } from "@/lib/filings";
import { forUser, UserError } from "@/lib/http";

export const maxDuration = 120;
export const POST = (req: Request) =>
  forUser(async (userId) => {
    const body = await req.json().catch(() => null);
    if (typeof body?.id !== "string" || typeof body?.stop !== "string") throw new UserError("Unknown step.");
    await answerStop(userId, body.id, body.stop, body.answer);
  });
