import { bearerToken, tokensMatch } from "@skeleton-key/scaffold";

export const DEV_FALLBACK_TOKEN = "dev-only-change-me";

/**
 * Resolve the admin token. In production an explicit environment variable is
 * mandatory; the development fallback exists only to keep first-run friction
 * low and is printed in the app README.
 */
export function expectedAdminToken(): string | null {
  const configured = process.env.CAULDRON_ADMIN_TOKEN?.trim();
  if (configured) {
    return configured;
  }
  if (process.env.NODE_ENV === "production") {
    return null;
  }
  return DEV_FALLBACK_TOKEN;
}

export function isAuthorized(authorizationHeader: string | null): boolean {
  const expected = expectedAdminToken();
  if (!expected) {
    return false;
  }
  return tokensMatch(bearerToken(authorizationHeader), expected);
}
