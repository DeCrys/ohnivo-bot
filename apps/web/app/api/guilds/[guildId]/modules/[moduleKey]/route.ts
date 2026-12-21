import { NextResponse } from "next/server";
import { z } from "zod";
import {
  MODULE_DEFINITIONS,
  isModuleKey,
  parseModuleConfig,
  validateModuleForEnable,
} from "@ohnivo/shared";
import { requireApiUser } from "@/lib/auth/session";
import { logAudit } from "@/lib/audit";
import { AppError } from "@/lib/errors";
import { assertGuildAccess, isValidGuildId } from "@/lib/guild-access";
import { assertSameOrigin, errorResponse, parseJson } from "@/lib/http";
import { isMissingModulesTableError } from "@/lib/modules";
import { getServiceClient } from "@/lib/supabase/service";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  enabled: z.boolean(),
  config: z.unknown().optional(),
});

export async function PUT(
  request: Request,
  { params }: { params: { guildId: string; moduleKey: string } },
) {
  try {
    assertSameOrigin(request);
    const session = await requireApiUser();
    if (!isValidGuildId(params.guildId)) throw new AppError("forbidden", "Invalid guild id");
    if (!isModuleKey(params.moduleKey)) throw new AppError("not_found", "Unknown module");
    const definition = MODULE_DEFINITIONS[params.moduleKey];
    if (!definition.available) {
      throw new AppError("invalid_input", "Module is not available yet", {
        reason: "module_unavailable",
      });
    }
    await assertGuildAccess(session.user.id, params.guildId);

    const body = await parseJson(request, (value) => bodySchema.parse(value));
    const config = parseModuleConfig(
      params.moduleKey,
      body.config === undefined ? definition.defaultConfig : body.config,
    );
    if (body.enabled) {
      const issue = validateModuleForEnable(params.moduleKey, config);
      if (issue) {
        throw new AppError("invalid_input", "Module configuration is incomplete", { reason: issue });
      }
    }

    const { error } = await getServiceClient()
      .from("guild_modules")
      .upsert(
        {
          guild_id: params.guildId,
          module_key: params.moduleKey,
          enabled: body.enabled,
          config,
          updated_by: session.user.id,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "guild_id,module_key" },
      );
    if (error) {
      if (isMissingModulesTableError(error)) {
        throw new AppError("module_not_ready", "Modules are not set up yet", {
          reason: "not_ready",
        });
      }
      throw new AppError("unknown", `Module update failed: ${error.message}`);
    }

    await logAudit({
      actorUserId: session.user.id,
      action: "guild.module.update",
      guildId: params.guildId,
      meta: { moduleKey: params.moduleKey, enabled: body.enabled },
    });

    return NextResponse.json({ ok: true, enabled: body.enabled, config });
  } catch (error) {
    return errorResponse(error);
  }
}
