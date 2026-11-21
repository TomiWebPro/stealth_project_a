/**
 * Authoritative unified workspace timeline derivation + query helpers (C365
 * follow-up).
 *
 * The backend (`TimelineRepository`) derives the whole newest-first stream fresh
 * on every call from the same authoritative stores the individual feeds read —
 * there is no second index. `lib/timeline` reproduces that derivation exactly so
 * mock mode stays at feature parity with live mode and the parity guard can drive
 * both transports over the very same seeds.
 */

import { ApiError } from "../api/client";
import type {
  Asset,
  AssetStatus,
  Comment,
  Conversation,
  Job,
  Message,
  Project,
  Timeline,
  TimelineEntry,
  TimelineKind,
  TimelineKindCount,
  TimelineTone,
} from "./types";

/** Optional filters mirrored from the authoritative `/timeline` endpoint. */
export interface TimelineOptions {
  readonly projectId?: string;
  readonly kind?: TimelineKind;
  readonly limit?: number;
}

/** The authoritative stores the timeline is derived from (no second index). */
export interface TimelineSeeds {
  readonly projects: readonly Project[];
  readonly assets: readonly Asset[];
  readonly jobs: readonly Job[];
  readonly conversations: readonly Conversation[];
  readonly messages: readonly Message[];
  readonly comments: readonly Comment[];
  readonly uploads: readonly TimelineUpload[];
  readonly now: string;
}

/** The small upload-ticket slice the timeline projects (a `UploadFeedRecord` fits). */
export interface TimelineUpload {
  readonly upload_id: string;
  readonly project_id: string;
  readonly filename: string;
  readonly status: string;
  readonly created_at: string;
}

/** Canonical domain kinds in the backend's `get_args(TimelineKind)` order. */
const VALID_KINDS: readonly TimelineKind[] = [
  "project",
  "asset",
  "job",
  "conversation",
  "message",
  "comment",
  "upload",
];
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 100;
const PREVIEW_CHARS = 160;

/** Whitespace-normalise and truncate a display preview like the backend `_preview`. */
function preview(text: string): string {
  const cleaned = text.trim().split(/\s+/).filter(Boolean).join(" ");
  return cleaned.length <= PREVIEW_CHARS ? cleaned : `${cleaned.slice(0, PREVIEW_CHARS)}…`;
}

/** Mirrors the backend `_job_tone`. */
function jobTone(status: Job["status"]): TimelineTone {
  if (status === "succeeded") return "success";
  if (status === "failed" || status === "canceled") return "danger";
  if (status === "running") return "accent";
  return "info";
}

/** Mirrors the backend `_asset_tone`. */
function assetTone(status: AssetStatus | undefined): TimelineTone {
  if (status === "failed") return "danger";
  if (status === "processing") return "accent";
  if (status === "pending") return "warning";
  return "success";
}

/** Mirrors the backend `_upload_tone`. */
function uploadTone(status: string): TimelineTone {
  return status === "complete" ? "success" : "warning";
}

/**
 * Mirror the router's 422 validation so mock and live fail identically: a
 * malformed `project_id`, an unknown `kind`, or a `limit` outside 1..100 are
 * rejected with the same normalized error envelope.
 */
export function validateTimelineArgs(options: TimelineOptions = {}): void {
  if (options.projectId !== undefined && !UUID_PATTERN.test(options.projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
  if (options.kind !== undefined && !VALID_KINDS.includes(options.kind)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid timeline kind.",
      details: [
        {
          field: "kind",
          message: "kind must be one of project, asset, job, conversation, message, comment, upload",
        },
      ],
    });
  }
  if (
    options.limit !== undefined &&
    (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Timeline limit must be between 1 and 100.",
      details: [{ field: "limit", message: "limit must be between 1 and 100" }],
    });
  }
}

/**
 * Derive the newest-first unified timeline exactly as the backend repository
 * does: one compact entry per domain entity, joined to project context, sorted
 * by descending `(occurred_at, kind, id)`. Soft-deleted assets and orphan
 * messages are excluded. `total` and the zero-filled `by_kind` counts describe
 * the whole filtered scope before the `limit` page is applied.
 */
export function deriveTimeline(seeds: TimelineSeeds, options: TimelineOptions = {}): Timeline {
  const { projects, assets, jobs, conversations, messages, comments, uploads, now } = seeds;
  const { projectId, kind, limit = DEFAULT_LIMIT } = options;
  const inScope = (entityProjectId: string) =>
    projectId === undefined || entityProjectId === projectId;
  const entries: TimelineEntry[] = [];

  if (kind === undefined || kind === "project") {
    for (const project of projects) {
      if (!inScope(project.id)) continue;
      entries.push({
        kind: "project",
        id: project.id,
        project_id: project.id,
        occurred_at: project.created_at,
        label: project.name,
        detail: project.description ?? null,
        tone: "info",
      });
    }
  }

  if (kind === undefined || kind === "asset") {
    for (const asset of assets) {
      if (asset.status === "deleted" || !inScope(asset.project_id)) continue;
      entries.push({
        kind: "asset",
        id: asset.id,
        project_id: asset.project_id,
        occurred_at: asset.created_at,
        label: asset.name,
        detail: `${asset.type} · v${asset.version ?? 1}`,
        tone: assetTone(asset.status),
      });
    }
  }

  if (kind === undefined || kind === "job") {
    for (const job of jobs) {
      if (!inScope(job.project_id)) continue;
      entries.push({
        kind: "job",
        id: job.id,
        project_id: job.project_id,
        occurred_at: job.created_at,
        label: job.operation_id,
        detail: `attempt ${job.attempt ?? 1}`,
        tone: jobTone(job.status),
      });
    }
  }

  if (kind === undefined || kind === "conversation") {
    for (const conversation of conversations) {
      if (!inScope(conversation.project_id)) continue;
      entries.push({
        kind: "conversation",
        id: conversation.id,
        project_id: conversation.project_id,
        occurred_at: conversation.updated_at,
        label: conversation.title,
        detail: `${conversation.message_count ?? 0} messages`,
        tone: "info",
      });
    }
  }

  if (kind === undefined || kind === "message") {
    const byId = new Map(conversations.map((conversation) => [conversation.id, conversation]));
    for (const message of messages) {
      const conversation = byId.get(message.conversation_id);
      if (!conversation || !inScope(conversation.project_id)) continue;
      entries.push({
        kind: "message",
        id: message.id,
        project_id: conversation.project_id,
        occurred_at: message.created_at,
        label: `${message.role} message`,
        detail: preview(message.content),
        tone: "neutral",
      });
    }
  }

  if (kind === undefined || kind === "comment") {
    for (const comment of comments) {
      if (!inScope(comment.project_id)) continue;
      entries.push({
        kind: "comment",
        id: comment.id,
        project_id: comment.project_id,
        occurred_at: comment.created_at,
        label: "Comment",
        detail: preview(comment.body),
        tone: "neutral",
      });
    }
  }

  if (kind === undefined || kind === "upload") {
    for (const upload of uploads) {
      if (!inScope(upload.project_id)) continue;
      entries.push({
        kind: "upload",
        id: upload.upload_id,
        project_id: upload.project_id,
        occurred_at: upload.created_at,
        label: upload.filename,
        detail: upload.status,
        tone: uploadTone(upload.status),
      });
    }
  }

  entries.sort(
    (a, b) =>
      b.occurred_at.localeCompare(a.occurred_at) ||
      b.kind.localeCompare(a.kind) ||
      b.id.localeCompare(a.id),
  );

  const counts: Record<TimelineKind, number> = {
    project: 0,
    asset: 0,
    job: 0,
    conversation: 0,
    message: 0,
    comment: 0,
    upload: 0,
  };
  for (const entry of entries) counts[entry.kind] += 1;
  const byKind: TimelineKindCount[] = VALID_KINDS.map((entryKind) => ({
    kind: entryKind,
    count: counts[entryKind],
  }));

  return {
    items: entries.slice(0, limit),
    total: entries.length,
    by_kind: byKind,
    generated_at: now,
  };
}

/** Query-string values for the live `/timeline` request. */
export function timelineQueryParams(
  options: TimelineOptions = {},
): Record<string, string | number | undefined> {
  return {
    project_id: options.projectId,
    kind: options.kind,
    limit: options.limit,
  };
}
