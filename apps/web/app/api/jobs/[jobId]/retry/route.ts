import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth/session";
import { logAudit } from "@/lib/audit";
import { checkBotPresence } from "@/lib/discord";
import { AppError } from "@/lib/errors";
import { assertGuildAccess } from "@/lib/guild-access";
import { assertSameOrigin, errorResponse, parseJson } from "@/lib/http";
import { applySummary, initialProgress, requireBotPresent } from "@/lib/jobs";
import { isRetryableApplyFailure } from "@/lib/apply-errors";
import { getServiceClient } from "@/lib/supabase/service";
import type { ApplyJobRow } from "@/lib/types";
import { assertApplyRateLimit } from "@/lib/usage-limits";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  confirmReplace: z.literal(true).optional(),
});

export async function POST(
  request: Request,
  { params }: { params: { jobId: string } },
) {
  try {
    assertSameOrigin(request);
    const session = await requireApiUser();
    const body = await parseJson(request, (value) => bodySchema.parse(value));
    const service = getServiceClient();
    const { data, error } = await service
      .from("apply_jobs")
      .select("*")
      .eq("id", params.jobId)
      .eq("user_id", session.user.id)
      .maybeSingle();
    if (error) throw new AppError("unknown", `Job lookup failed: ${error.message}`);
    if (!data) throw new AppError("not_found", "Job not found");

    const job = data as ApplyJobRow;
    const access = await assertGuildAccess(session.user.id, job.guild_id);

    if (job.status !== "failed" && job.status !== "rolled_back") {
      throw new AppError("invalid_input", "Only failed builds can be retried");
    }
    if (!isRetryableApplyFailure(job.error, job.progress)) {
      throw new AppError("invalid_input", "This build failure is not retryable");
    }
    if (job.cost > 0) {
      throw new AppError("invalid_input", "Paid builds require a new charge before retrying");
    }
    if (job.mode === "replace" && body.confirmReplace !== true) {
      throw new AppError("invalid_input", "Retrying a replacement requires confirmation");
    }

    await assertApplyRateLimit(session.user.id);

    const { data: activeJob, error: activeJobError } = await service
      .from("apply_jobs")
      .select("id")
      .eq("blueprint_id", job.blueprint_id)
      .neq("id", job.id)
      .in("status", ["queued", "running"])
      .maybeSingle();
    if (activeJobError) {
      throw new AppError("unknown", `Active job lookup failed: ${activeJobError.message}`);
    }
    if (activeJob) throw new AppError("job_active", "Another build is already running");

    const botPresent = await requireBotPresent(access.guild, checkBotPresence);
    if (!botPresent) throw new AppError("bot_missing", "The bot is not on this guild");

    const { data: updated, error: updateError } = await service
      .from("apply_jobs")
      .update({
        status: "queued",
        progress: initialProgress(job.blueprint_snapshot, job.mode),
        summary: applySummary(job.blueprint_snapshot, job.mode),
        error: null,
        locked_by: null,
        locked_at: null,
        started_at: null,
        finished_at: null,
      })
      .eq("id", job.id)
      .eq("user_id", session.user.id)
      .in("status", ["failed", "rolled_back"])
      .select("*")
      .maybeSingle();

    if (updateError?.code === "23505") {
      throw new AppError("job_active", "Another build is already running");
    }
    if (updateError) throw new AppError("unknown", `Retry failed: ${updateError.message}`);
    if (!updated) throw new AppError("job_active", "This build is no longer retryable");

    const { error: blueprintError } = await service
      .from("blueprints")
      .update({ status: "queued" })
      .eq("id", job.blueprint_id)
      .eq("user_id", session.user.id);
    if (blueprintError) {
      console.error("[jobs] retry blueprint status update failed", blueprintError.message);
    }

    await logAudit({
      actorUserId: session.user.id,
      action: "apply.retry",
      guildId: job.guild_id,
      jobId: job.id,
      meta: { mode: job.mode, attempt: job.attempts + 1 },
    });

    return NextResponse.json({ jobId: job.id, status: "queued" });
  } catch (error) {
    return errorResponse(error);
  }
}
