/**
 * Validates a callback/redirect URL to prevent open redirect vulnerabilities.
 * Only permits relative paths starting with a single '/' on the same origin.
 */
export function sanitizeCallbackUrl(
  rawUrl?: string | null,
  fallback = "/dashboard"
): string {
  if (!rawUrl || typeof rawUrl !== "string") {
    return fallback;
  }

  const trimmed = rawUrl.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    trimmed.includes("://") ||
    trimmed.toLowerCase().startsWith("javascript:")
  ) {
    return fallback;
  }

  return trimmed;
}
