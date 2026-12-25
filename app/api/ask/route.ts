import { answerQuestion } from "@/lib/agent/explain";
import { usesDemoReader } from "@/lib/agent/llm";
import { redact } from "@/lib/documents";
import { forUser, UserError } from "@/lib/http";
import { allow } from "@/lib/ratelimit";

export const POST = (req: Request) =>
  forUser(async (userId) => {
    const question = String((await req.json().catch(() => null))?.question ?? "").trim();
    if (question.length < 3 || question.length > 400) throw new UserError("Ask a question of up to 400 characters.");
    if (!allow(`ask:${userId}`, 20, 60_000)) throw new UserError("That's a lot of questions. Wait a minute.", 429);
    return answerQuestion(redact(question), !usesDemoReader());
  });
