import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { AskInput, DeleteAccountInput, PasswordInput, PasswordLinkInput } from "@/lib/inputs";
import { Answers } from "@/lib/agent/graph";
import { openApi } from "@/lib/openapi";
import { ProfileInput } from "@/lib/profile";

const LEFT_OUT = ["auth/[...nextauth]", "openapi"]; // NextAuth's own routes, and the docs themselves

it("describes every route, and nothing that doesn't exist", () => {
  const routes = readdirSync("app/api", { recursive: true, encoding: "utf8" })
    .map((file) => file.replaceAll("\\", "/"))
    .filter((file) => file.endsWith("/route.ts") && !LEFT_OUT.includes(file.slice(0, -"/route.ts".length)))
    .flatMap((file) => {
      const methods = readFileSync(`app/api/${file}`, "utf8").matchAll(/export (?:const|(?:async )?function) (GET|POST|PUT|PATCH|DELETE)\b/g);
      return [...methods].map((m) => `${m[1]} /api/${file.slice(0, -"/route.ts".length)}`);
    });
  const described = Object.entries(openApi.paths).flatMap(([path, methods]) => Object.keys(methods).map((m) => `${m.toUpperCase()} ${path}`));
  expect(routes.length).toBeGreaterThan(0);
  expect(described.toSorted()).toEqual(routes.toSorted());
});

it("gives examples that the routes accept", () => {
  const example = (body: { content: { "application/json": { example?: unknown } } }) => body.content["application/json"].example;
  const { paths } = openApi;
  expect(PasswordLinkInput.safeParse(example(paths["/api/password"].post.requestBody)).success).toBe(true);
  expect(PasswordInput.safeParse(example(paths["/api/password"].put.requestBody)).success).toBe(true);
  expect(DeleteAccountInput.safeParse(example(paths["/api/account"].delete.requestBody)).success).toBe(true);
  expect(ProfileInput.safeParse(example(paths["/api/profile"].put.requestBody)).success).toBe(true);
  expect(AskInput.safeParse(example(paths["/api/ask"].post.requestBody)).success).toBe(true);
  for (const { value } of Object.values(paths["/api/filing/answer"].post.requestBody.content["application/json"].examples))
    expect(Answers[value.stop as keyof typeof Answers].safeParse(value.answer).success).toBe(true);
});
