import { startFiling } from "@/lib/filings";
import { forUser } from "@/lib/http";

export const maxDuration = 300;
export const POST = () => forUser((userId) => startFiling(userId));
