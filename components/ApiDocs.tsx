"use client";
import "swagger-ui-dist/swagger-ui.css";
import "./api-docs.css";
import { useEffect, useRef, useState } from "react";

/** Swagger UI in the site's own colours. It's large, so it loads only on this page. */
export function ApiDocs({ url }: { url: string }) {
  const place = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  useEffect(() => {
    let here = true;
    const page = document.documentElement;
    page.classList.add("dark-mode"); // switches on Swagger UI's own dark mode
    import("swagger-ui-dist/swagger-ui-es-bundle.js").then(
      ({ default: SwaggerUI }) => {
        if (!here || !place.current) return;
        SwaggerUI({ url, domNode: place.current, deepLinking: true, docExpansion: "list", defaultModelsExpandDepth: -1, onComplete: () => here && setState("ready") });
      },
      () => here && setState("failed"),
    );
    return () => {
      here = false;
      page.classList.remove("dark-mode");
    };
  }, [url]);
  return (
    <>
      {state === "loading" && <p role="status" className="mt-10 text-dim">Loading the routes…</p>}
      {state === "failed" && <p role="alert" className="notice notice-bad mt-10">The routes didn&apos;t load. Refresh the page, or open the spec itself.</p>}
      <div ref={place} className="mt-6" />
    </>
  );
}
