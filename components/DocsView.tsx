import Link from "next/link";
import { ApiDocs } from "./ApiDocs";

const SPEC = "/api/openapi";

export function DocsView({ signedIn }: { signedIn: boolean }) {
  return (
    <main className="mx-auto max-w-5xl px-5 pt-10 pb-24 sm:px-8 lg:pt-14">
      <h1>API docs</h1>
      <p className="mt-3 max-w-[60ch] text-xl text-dim">Every route this app uses, in the order a return needs them. The rules shown here are the ones the routes check.</p>
      <p className="notice mt-7">
        {signedIn
          ? "Try it out sends real requests from your account, so it can change your return."
          : <>Most routes need an account. <Link className="link" href="/signin">Sign in</Link> first if you want to try them.</>}
      </p>
      <p className="mt-5"><a className="link" href={SPEC} target="_blank" rel="noreferrer">Open the OpenAPI file</a> <span className="text-dim">to import it into Postman or another tool.</span></p>
      <ApiDocs url={SPEC} />
    </main>
  );
}
