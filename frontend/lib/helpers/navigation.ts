/**
 * Validate an internal redirect target to prevent open-redirect vulnerabilities.
 * Only relative paths starting with a single "/" are accepted.
 */
export function sanitizeRedirectPath(
  nextPath: string | null | undefined,
  fallback = "/dashboard",
): string {
  if (!nextPath) {
    return fallback;
  }
  const trimmed = nextPath.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    trimmed.includes("://")
  ) {
    return fallback;
  }
  if (trimmed === "/login" || trimmed === "/register") {
    return fallback;
  }
  return trimmed;
}

export function buildLoginHref(nextPath?: string | null): string {
  const safeNext = sanitizeRedirectPath(nextPath, "");
  if (!safeNext) {
    return "/login";
  }
  return `/login?next=${encodeURIComponent(safeNext)}`;
}

export function buildRegisterHref(nextPath?: string | null): string {
  const safeNext = sanitizeRedirectPath(nextPath, "");
  if (!safeNext) {
    return "/register";
  }
  return `/register?next=${encodeURIComponent(safeNext)}`;
}
