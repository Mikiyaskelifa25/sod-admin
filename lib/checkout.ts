export const GUMROAD_HOME_URL = "https://gumroad.com/";

export function isGumroadProductUrl(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return false;
    const hostname = url.hostname.toLowerCase().replace(/^www\./, "");
    const isGumroad =
      hostname === "gumroad.com" ||
      hostname.endsWith(".gumroad.com") ||
      hostname === "gum.co" ||
      hostname.endsWith(".gum.co");
    if (!isGumroad) return false;
    return url.pathname.replace(/\/+$/, "").length > 1;
  } catch {
    return false;
  }
}

export function gumroadLink(value?: string | null): string {
  return value && isGumroadProductUrl(value) ? value : GUMROAD_HOME_URL;
}

export function isGumroadReady(value?: string | null): boolean {
  return Boolean(value && isGumroadProductUrl(value));
}

export function buyUrlFor(
  gumroadUrl?: string | null,
  fallbackUrl?: string | null,
): string {
  return gumroadLink(gumroadUrl || fallbackUrl);
}
