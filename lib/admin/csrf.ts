import { headers } from "next/headers";

export class CsrfError extends Error {}

export async function assertSameOrigin(): Promise<void> {
  const requestHeaders = await headers();
  const origin = requestHeaders.get("origin");

  if (origin) {
    let originHost: string;
    try {
      originHost = new URL(origin).host;
    } catch {
      throw new CsrfError("Invalid request origin");
    }
    const hosts = [
      requestHeaders.get("host"),
      ...(requestHeaders.get("x-forwarded-host") ?? "").split(",").map((value) => value.trim()),
    ].filter(Boolean);
    if (!hosts.includes(originHost)) {
      throw new CsrfError("Invalid request origin");
    }
    return;
  }

  const fetchSite = requestHeaders.get("sec-fetch-site");
  if (fetchSite === "same-origin" || fetchSite === "none") return;
  throw new CsrfError("Missing or cross-site request origin");
}
