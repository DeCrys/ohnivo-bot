import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth/session";
import { checkBotPresence, syncUserGuilds } from "@/lib/discord";
import { getManagedGuilds } from "@/lib/guilds";
import { assertSameOrigin, errorResponse } from "@/lib/http";
import { getServiceClient } from "@/lib/supabase/service";

export const dynamic = "force-dynamic";

const PRESENCE_CONCURRENCY = 5;

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await requireApiUser();
    const count = await syncUserGuilds(session.user.id, session.discordAccessToken);

    const guilds = await getManagedGuilds(session.user.id);
    const checkedAt = new Date().toISOString();
    const service = getServiceClient();
    let cursor = 0;

    async function worker(): Promise<void> {
      while (cursor < guilds.length) {
        const guild = guilds[cursor];
        cursor += 1;
        const present = await checkBotPresence(guild.id);
        if (present === null) continue;
        await service
          .from("guilds")
          .update({ bot_present: present, bot_present_checked_at: checkedAt })
          .eq("id", guild.id);
      }
    }

    const workers = Math.min(PRESENCE_CONCURRENCY, guilds.length);
    await Promise.all(Array.from({ length: workers }, () => worker()));

    return NextResponse.json({ ok: true, count });
  } catch (error) {
    return errorResponse(error);
  }
}
