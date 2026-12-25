import { z } from "zod";
import { Answers } from "./agent/graph";
import { AskInput, DeleteAccountInput, PasswordInput, PasswordLinkInput } from "./inputs";
import { ProfileInput } from "./profile";
import { DOCUMENT_KINDS } from "./tax/fields";

/** One of the routes' own input checks, as JSON Schema. The docs can't drift from what the routes accept. */
function schemaOf(input: z.ZodType) {
  const schema = z.toJSONSchema(input, {
    io: "input",
    // "format" already says it, and these patterns are very long.
    override: ({ jsonSchema }) => void (jsonSchema.format && delete jsonSchema.pattern),
  });
  delete schema.$schema;
  return schema;
}

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const json = <More extends object>(schema: object, more = {} as More) => ({ content: { "application/json": { schema, ...more } } });
const body = (input: z.ZodType, example: unknown) => ({ required: true, ...json(schemaOf(input), { example }) });

type Failures = Record<number, [when: string, message: string]>;
const BROKEN = "That didn't work. Nothing was submitted. Try again in a moment.";

/** What a route answers: its result, then each way it can fail, with the exact words. */
function answers(result: object, failures: Failures) {
  const failed = Object.entries<Failures[number]>({ ...failures, 500: ["Something went wrong on the server", BROKEN] });
  return {
    200: result,
    ...Object.fromEntries(failed.map(([status, [when, error]]) => [status, { description: when, ...json(ref("Error"), { example: { error } }) }])),
  };
}
const DONE = { description: "Done", ...json(ref("Done")) };
const SIGNED_OUT: Failures = { 401: ["You aren't signed in", "Sign in to continue."] };
const SUBMITTED = "This return is already submitted.";

const AMOUNTS = {
  grossSalary: 1450000, savingsInterest: 8400, depositInterest: 22000, dividends: 3100, exemptAllowances: 120000,
  professionalTax: 2400, homeLoanInterest: 0, sec80C: 150000, sec80CCD1B: 0, sec80D: 18000, sec80CCD2: 60000,
  tds: 86200, selfPaidTax: 0,
};
const TOKEN = "the-part-after-the-#-in-the-link";
const ID = "the-id-of-your-return";

export const openApi = {
  openapi: "3.1.0",
  info: {
    title: "TaxAI API",
    version: "1.0.0",
    description:
      "The routes that TaxAI's own pages use. Most of them need an account: sign in on /signin, and the browser then sends the session cookie by itself. Submitting goes to a practice portal, never to the Income Tax Department.",
  },
  servers: [{ url: "/" }],
  tags: [
    { name: "Account", description: "First, an account and the details that go on the return" },
    { name: "Documents", description: "Then Form 16, AIS and the rest. Only their text is kept, encrypted" },
    { name: "Return", description: "It reads the documents, stops for three approvals, and submits" },
    { name: "Questions", description: "Tax rules, explained from a set of notes" },
  ],
  paths: {
    "/api/password": {
      post: {
        tags: ["Account"],
        operationId: "sendPasswordLink",
        summary: "Email a link to choose a password",
        description: "For a new account and for a forgotten password. The answer is the same whether or not the address has an account. Google accounts are created when you first sign in with Google.",
        security: [],
        requestBody: body(PasswordLinkInput, { email: "asha@example.com" }),
        responses: answers(DONE, {
          400: ["The email can't be used", "Enter a valid email address."],
          429: ["More than 3 links to this address in 15 minutes, or too many for everyone", "We've already sent a few links to this address. Check your spam folder, or wait 15 minutes."],
          503: ["Email isn't set up on the server", "This site can't send email yet, so it can't send you a link."],
        }),
      },
      put: {
        tags: ["Account"],
        operationId: "setPassword",
        summary: "Choose the password",
        description: "Creates the account, or replaces its password and signs it out everywhere. A link works once, for one hour.",
        security: [],
        requestBody: body(PasswordInput, { token: TOKEN, password: "a long password" }),
        responses: answers(DONE, {
          400: ["The password can't be used", "Use at least 10 characters for your password."],
          410: ["The link no longer works", "This link has expired or was already used. Ask for a new one."],
        }),
      },
    },
    "/api/account": {
      delete: {
        tags: ["Account"],
        operationId: "deleteAccount",
        summary: "Delete your account",
        description: "Deletes the account, your details, documents and returns, and the agent's saved progress. This can't be undone. Confirm with your password, or with your email address if the account only uses Google.",
        requestBody: body(DeleteAccountInput, { confirm: "a long password" }),
        responses: answers(DONE, {
          ...SIGNED_OUT,
          400: ["There is no confirmation", "Type your password, or your email address if you sign in with Google."],
          403: ["The confirmation is wrong", "That password isn't right."],
          409: ["The return is being worked on", "Your return is being worked on. Wait for this step to finish, then try again."],
          429: ["More than 10 tries in 15 minutes", "Too many tries. Wait 15 minutes."],
        }),
      },
    },
    "/api/profile": {
      put: {
        tags: ["Account"],
        operationId: "saveProfile",
        summary: "Save your details",
        description: "Replaces all of them. A return in progress starts again, because its figures depend on these.",
        requestBody: body(ProfileInput, {
          fullName: "Asha Example", pan: "ABCPE1234F", dob: "1990-06-15", address: "14 Lake View Road, Pune 411001",
          bankAccount: "123456789012", ifsc: "HDFC0001234", situations: [],
        }),
        responses: answers(DONE, {
          ...SIGNED_OUT,
          400: ["A detail is missing or wrong", "Enter an individual's PAN, like ABCPE1234F."],
          409: ["The return is already submitted", "This return is already submitted, so its details can't change."],
        }),
      },
    },
    "/api/documents": {
      post: {
        tags: ["Documents"],
        operationId: "addDocument",
        summary: "Add a document",
        description: "A PDF or a text file. PDFs from the tax portal open by themselves, with the PAN and date of birth in your details. A return in progress starts again.",
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                required: ["file", "kind"],
                properties: {
                  file: { type: "string", format: "binary", description: "Up to 10 MB" },
                  kind: { type: "string", enum: Object.keys(DOCUMENT_KINDS), description: Object.entries(DOCUMENT_KINDS).map(([kind, name]) => `${kind}: ${name}`).join(", ") },
                  password: { type: "string", default: "", description: "Only for a PDF locked with some other password" },
                },
              },
            },
          },
        },
        responses: answers(DONE, {
          ...SIGNED_OUT,
          400: ["The file can't be read, or your details are missing", "This PDF is locked. Check the PAN and date of birth in your profile, or enter its password."],
          409: ["The return is submitted, or it's being worked on", "Wait for the current step to finish."],
          413: ["The file is too big", "Files can be up to 10 MB."],
        }),
      },
      delete: {
        tags: ["Documents"],
        operationId: "removeDocument",
        summary: "Remove a document",
        description: "A return in progress starts again.",
        parameters: [{ name: "id", in: "query", required: true, schema: { type: "string" }, description: "The document's id, which the /filing page gets from the server" }],
        responses: answers(DONE, {
          ...SIGNED_OUT,
          409: ["The return is submitted, or it's being worked on", SUBMITTED],
        }),
      },
    },
    "/api/filing": {
      post: {
        tags: ["Return"],
        operationId: "startReturn",
        summary: "Read the documents",
        description: "Starts a new return, and answers once every document is read. That can take a few minutes. The return then waits at its first stop, review_figures.",
        responses: answers(DONE, {
          ...SIGNED_OUT,
          400: ["There is nothing to read yet", "Add at least one document first."],
          409: ["It's being read, or it's already submitted", "Your documents are already being read."],
          503: ["Groq isn't available", "Groq's usage limit is reached. Wait a while, then read your documents again."],
        }),
      },
    },
    "/api/filing/answer": {
      post: {
        tags: ["Return"],
        operationId: "answerStop",
        summary: "Approve a stop, or go back",
        description: "The return waits at three stops, in this order: review_figures, choose_regime and approve_form. It moves on only with your answer to the stop it's at. Approving the form submits it to the practice portal. No route returns the return's id or the form's fingerprint yet: the /filing page gets both from the server.",
        requestBody: {
          required: true,
          ...json(
            { oneOf: Object.entries(Answers).map(([stop, answer]) => schemaOf(z.object({ id: z.string(), stop: z.literal(stop), answer }))) },
            {
              examples: {
                figures: { summary: "Approve the figures", value: { id: ID, stop: "review_figures", answer: { amounts: AMOUNTS } } },
                regime: { summary: "Choose a regime", value: { id: ID, stop: "choose_regime", answer: { regime: "new" } } },
                form: { summary: "Approve the form", value: { id: ID, stop: "approve_form", answer: { formHash: "the-fingerprint-of-the-form-you-read" } } },
                back: { summary: "Go back a step", value: { id: ID, stop: "approve_form", answer: { back: true } } },
              },
            },
          ),
        },
        responses: answers(DONE, {
          ...SIGNED_OUT,
          400: ["The answer doesn't fit the stop", "Check the amounts: use whole rupees, zero or more."],
          409: ["The return has moved on, or the form has changed", "The form has changed since you opened it. Refresh and check it again."],
        }),
      },
    },
    "/api/filing/summary": {
      get: {
        tags: ["Return"],
        operationId: "getSummary",
        summary: "Download the summary",
        description: "A PDF of the return, once it's submitted. If you aren't signed in, it sends you to the sign-in page.",
        responses: {
          200: { description: "The summary", content: { "application/pdf": { schema: { type: "string", format: "binary" } } } },
          404: { description: "The return isn't submitted yet", content: { "text/plain": { schema: { type: "string" }, example: "Submit your return first." } } },
        },
      },
    },
    "/api/ask": {
      post: {
        tags: ["Questions"],
        operationId: "askQuestion",
        summary: "Ask about a tax rule",
        description: "Personal details are taken out of the question first. The answer names the rule notes it was written from.",
        requestBody: body(AskInput, { question: "Does 80C count in the new regime?" }),
        responses: answers({ description: "The answer", ...json(ref("Answer")) }, {
          ...SIGNED_OUT,
          400: ["The question is too short or too long", "Ask a question of up to 400 characters."],
          429: ["More than 20 questions in a minute", "That's a lot of questions. Wait a minute."],
        }),
      },
    },
  },
  security: [{ session: [] }],
  components: {
    securitySchemes: {
      session: { type: "apiKey", in: "cookie", name: "next-auth.session-token", description: "Set when you sign in on /signin. On https its name starts with __Secure-." },
    },
    schemas: {
      Done: { type: "object", required: ["ok"], properties: { ok: { type: "boolean", const: true } } },
      Error: { type: "object", required: ["error"], properties: { error: { type: "string", description: "What went wrong, in words you can show to people" } } },
      Answer: {
        type: "object",
        required: ["text", "sources"],
        properties: {
          text: { type: "string" },
          sources: {
            type: "array",
            items: { type: "object", required: ["title", "source", "url"], properties: { title: { type: "string" }, source: { type: "string" }, url: { type: "string", format: "uri" } } },
          },
        },
      },
    },
  },
};
