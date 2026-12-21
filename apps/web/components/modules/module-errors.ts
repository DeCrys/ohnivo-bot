/** Maps API module errors to keys under the `modules.errors` message block. */
const KNOWN_ERRORS = new Set([
  "channel_required",
  "rule_required",
  "bad_words_required",
  "module_unavailable",
  "forbidden",
  "not_found",
  "invalid_input",
  "not_ready",
  "dm_failed",
]);

export function moduleErrorKey(code?: string, reason?: string): string {
  const candidate = reason ?? code ?? "unknown";
  return KNOWN_ERRORS.has(candidate) ? candidate : "unknown";
}
