import { answerQuestion } from "@/lib/agent/explain";
import { usesDemoReader } from "@/lib/agent/llm";
import { redact } from "@/lib/documents";
import { forUser, UserError } from "@/lib/http";
import { AskInput } from "@/lib/inputs";
import { allow } from "@/lib/ratelimit";

export const POST = (req: Request) =>
  forUser(async (userId) => {
    const input = AskInput.safeParse(await req.json().catch(() => null));
    if (!input.success) throw new UserError(input.error.issues[0].message);
    if (!(await allow(`ask:${userId}`, 20, 60_000))) throw new UserError("That's a lot of questions. Wait a minute.", 429);
    return answerQuestion(redact(input.data.question), !usesDemoReader());
  });
