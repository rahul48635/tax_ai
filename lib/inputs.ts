import { z } from "zod";

// What the smaller routes accept. They check requests with these, and the API docs are written from them.

export const PasswordLinkInput = z.object({ email: z.email("Enter a valid email address.").max(200) });

export const PasswordInput = z.object({
  token: z.string("Open the link in your email again.").min(1, "Open the link in your email again.").max(2000),
  password: z.string().min(10, "Use at least 10 characters for your password.").max(200),
});

const CONFIRM = "Type your password, or your email address if you sign in with Google.";
export const DeleteAccountInput = z.object({ confirm: z.string(CONFIRM).min(1, CONFIRM).max(200) }, CONFIRM);

const QUESTION = "Ask a question of up to 400 characters.";
export const AskInput = z.object({ question: z.string(QUESTION).trim().min(3, QUESTION).max(400, QUESTION) }, QUESTION);
