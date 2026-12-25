"use client";
import ErrorPage from "./error";
import "./globals.css";

/** The same page, for the rare error in the layout around every page. */
export default function GlobalError(props: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body><ErrorPage {...props} /></body>
    </html>
  );
}
