import { tokensMatch } from "./crm-schemas";

/** Vercel sends CRON_SECRET as a bearer token on scheduled path requests. */
export function authorizeAutomationRun(request: Request): Response | null {
  const secret = process.env["CRON_SECRET"];
  if (!secret) return Response.json({ ok: false }, { status: 503 });
  const token = /^Bearer ([^\s,]+)$/.exec(request.headers.get("authorization") ?? "")?.[1] ?? "";
  if (!tokensMatch(secret, token)) return Response.json({ ok: false }, { status: 401 });
  return null;
}
