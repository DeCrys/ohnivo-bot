import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("./env", () => ({ env: { DISCORD_BOT_TOKEN: "test-token" } }));

import { sendDiscordDm } from "./discord-dm";

afterEach(() => {
  vi.unstubAllGlobals();
});

const RECIPIENT_ID = "333333333333333333";
const DM_CHANNEL_ID = "111111111111111111";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("sendDiscordDm", () => {
  it("opens a DM channel and sends the payload", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ id: DM_CHANNEL_ID }))
      .mockResolvedValueOnce(jsonResponse({ id: "222222222222222222" }));
    vi.stubGlobal("fetch", fetchMock);

    await sendDiscordDm(RECIPIENT_ID, {
      content: "Ahoj",
      embeds: [],
      allowed_mentions: { parse: [], users: [RECIPIENT_ID] },
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [channelUrl, channelInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(channelUrl).toContain("/users/@me/channels");
    expect(channelInit.method).toBe("POST");
    expect(JSON.parse(String(channelInit.body))).toEqual({ recipient_id: RECIPIENT_ID });

    const [messageUrl, messageInit] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(messageUrl).toContain(`/channels/${DM_CHANNEL_ID}/messages`);
    expect(messageInit.method).toBe("POST");
    expect(JSON.parse(String(messageInit.body))).toMatchObject({ content: "Ahoj" });
  });

  it("maps a closed DM to dm_failed", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(jsonResponse({ id: DM_CHANNEL_ID }))
        .mockResolvedValueOnce(jsonResponse({ message: "Cannot send messages to this user" }, 403)),
    );

    await expect(sendDiscordDm(RECIPIENT_ID, { content: "Ahoj" })).rejects.toMatchObject({
      code: "dm_failed",
      detail: { reason: "dm_failed" },
    });
  });

  it("maps a failed channel open to dm_failed", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(jsonResponse({}, 403)));

    await expect(sendDiscordDm(RECIPIENT_ID, { content: "Ahoj" })).rejects.toMatchObject({
      code: "dm_failed",
      detail: { reason: "dm_failed" },
    });
  });
});
