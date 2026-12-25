import { z } from "zod";

// What the smaller routes accept. They check requests with these, and the API docs are written from them.

export const RegisterInput = z.object({
  email: z.email("Enter a valid email address.").max(200),
  password: z.string().min(10, "Use at least 10 characters for your password.").max(200),
});

const QUESTION = "Ask a question of up to 400 characters.";
export const AskInput = z.object({ question: z.string(QUESTION).trim().min(3, QUESTION).max(400, QUESTION) }, QUESTION);
