/**
 * Guild subpages with a lot of settings use the whole page: the guild sidebar
 * is dropped and the 1280px `.frame` cap is lifted for both the topbar and the
 * page content. Add new content-heavy subpages to FULL_PAGE_PATTERNS.
 */
const FULL_PAGE_PATTERNS: RegExp[] = [
  /^\/dashboard\/[^/]+\/modules\/[^/]+(?:\/.*)?$/,
];

export function isFullPageDashboardRoute(pathname: string): boolean {
  const path = pathname.replace(/\/+$/, "") || "/";
  return FULL_PAGE_PATTERNS.some((pattern) => pattern.test(path));
}
