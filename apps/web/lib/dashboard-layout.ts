/**
 * Guild-scoped dashboard routes (everything under /dashboard/<guildId>) render
 * full width now that the guild sidebar is gone; non-guild dashboard roots keep
 * the centered 1280px frame.
 */
const RESERVED_DASHBOARD_ROOTS = new Set(["servers", "billing", "admin", "new"]);

export function guildIdFromDashboardPath(pathname: string): string | null {
  const path = pathname.replace(/\/+$/, "") || "/";
  const match = path.match(/^\/dashboard\/([^/]+)(?:\/|$)/);
  if (!match || RESERVED_DASHBOARD_ROOTS.has(match[1])) return null;
  return match[1];
}

export function isWideDashboardRoute(pathname: string): boolean {
  return guildIdFromDashboardPath(pathname) !== null;
}

/**
 * Content-heavy guild subpages with a lot of settings use the whole page: the
 * guild header is dropped and the 1280px `.frame` cap is lifted for the page
 * content. Add new content-heavy subpages to FULL_PAGE_PATTERNS.
 */
const FULL_PAGE_PATTERNS: RegExp[] = [
  /^\/dashboard\/[^/]+\/modules\/[^/]+(?:\/.*)?$/,
];

export function isFullPageDashboardRoute(pathname: string): boolean {
  const path = pathname.replace(/\/+$/, "") || "/";
  return FULL_PAGE_PATTERNS.some((pattern) => pattern.test(path));
}
