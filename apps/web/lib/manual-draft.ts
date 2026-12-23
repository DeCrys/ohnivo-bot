export function blueprintEditorHref(guildId: string, blueprintId: string): string {
  return `/dashboard/${guildId}/ai/${blueprintId}`;
}

/** Create an empty manual draft through the API. Returns null on any failure. */
export async function createManualDraft(guildId: string): Promise<string | null> {
  try {
    const response = await fetch("/api/blueprints", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ guildId }),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { blueprintId?: unknown };
    return typeof data.blueprintId === "string" && data.blueprintId.length > 0
      ? data.blueprintId
      : null;
  } catch {
    return null;
  }
}
