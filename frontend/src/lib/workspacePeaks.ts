/**
 * Authoritative workspace peak-activity directory derivation + query helpers.
 *
 * The backend (`WorkspacePeaksRepository`) keeps no second index: every domain's
 * `peak_day`/`peak_count` is read verbatim from that domain's own
 * `/{domain}/calendar` active-day buckets (latest ISO date wins count ties), so
 * the directory cannot drift from the per-domain views. Every canonical domain
 * is emitted in declaration order with zero-filled values; `total_peak_records`
 * and `busiest_day` describe the whole filtered scope and are never bounded.
 *
 * Mock mode reproduces that composition by reusing the very same per-domain
 * calendar derivations the live endpoint reads, so parity holds for populated,
 * scoped, filtered, empty and error cases. Validation happens up front with the
 * shared 422 envelope and an unknown project yields a shared 404.
 *
 * The wire shape mirrors `backend/app/schemas/workspace_peaks.py`; it is declared
 * locally (as with `lib/workspaceFeeds`) so the transport stays decoupled from
 * the parity-checked canonical types index.
 */

import { ApiError } from "../api/client";
import { domainCalendarDays } from "./workspaceCalendar";
import type { WorkspaceCalendarSeeds } from "./workspaceCalendar";
import type { WorkspaceCalendarDomain, WorkspaceDomain } from "./types";

/** Canonical domain order used for the zero-filled directory (mirrors the backend tuple). */
export const WORKSPACE_PEAK_DOMAINS: readonly WorkspaceDomain[] = [
  "activity",
  "asset",
  "collaboration",
  "comment",
  "conversation",
  "event",
  "extension",
  "job",
  "lineage",
  "membership",
  "message",
  "orchestration",
  "organization",
  "pipeline",
  "project",
  "publish",
  "retry",
  "search",
  "tag",
  "timeline",
  "upload",
  "user",
  "version",
] as const;

/** Domains whose calendar derivations expose a project axis (the backend `_PROJECT_SCOPED` set). */
export const WORKSPACE_PEAKS_PROJECT_SCOPED: ReadonlySet<WorkspaceDomain> = new Set([
  "activity",
  "asset",
  "collaboration",
  "comment",
  "conversation",
  "event",
  "job",
  "lineage",
  "message",
  "orchestration",
  "pipeline",
  "publish",
  "retry",
  "search",
  "tag",
  "timeline",
  "upload",
  "version",
]);

/** Busiest day of one canonical domain, from its own calendar derivation. */
export interface WorkspacePeakEntry {
  domain: WorkspaceDomain;
  peak_day?: string | null;
  peak_count: number;
}

/** Zero-filled per-domain peak directory with whole-scope values (mirrors `WorkspacePeaks`). */
export interface WorkspacePeaks {
  peaks?: WorkspacePeakEntry[];
  total_peak_records: number;
  busiest_day?: string | null;
  generated_at: string;
}

/** Optional filters mirrored from the authoritative `/workspace/peaks` endpoint. */
export interface WorkspacePeaksOptions {
  readonly domain?: WorkspaceDomain;
  readonly projectId?: string;
}

/** All authoritative seed collections the 23 per-domain calendars read from. */
export type WorkspacePeaksSeeds = WorkspaceCalendarSeeds;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Effectively unlimited page so each domain's whole active-day set is read before
// the directory picks its single busiest day (matching the backend).
const ALL_DAYS = 1_000_000_000;

/** One domain's busiest day, with the backend's `(count, date)` tie-break baked in. */
interface Peak {
  readonly day: string;
  readonly count: number;
}

/**
 * Mirror the router's optional enum `domain` and optional-UUID `project_id`
 * validation so mock and live fail identically with the shared normalized 422
 * envelope. An unknown-but-valid project is raised as a normalized 404 by
 * {@link deriveWorkspacePeaks}, matching `ProjectRepository.get_or_raise`.
 */
export function validateWorkspacePeaksArgs(options: WorkspacePeaksOptions = {}): void {
  if (options.domain !== undefined && !WORKSPACE_PEAK_DOMAINS.includes(options.domain)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid workspace peak domain.",
      details: [
        { field: "domain", message: `domain must be one of ${WORKSPACE_PEAK_DOMAINS.join(", ")}` },
      ],
    });
  }
  if (options.projectId !== undefined && !UUID_PATTERN.test(options.projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
}

/** Latest ISO date wins count ties, exactly as the backend repository's `max` key. */
function busiestDay(peaks: readonly Peak[]): Peak | null {
  return peaks.reduce<Peak | null>(
    (best, peak) =>
      best === null || peak.count > best.count || (peak.count === best.count && peak.day > best.day)
        ? peak
        : best,
    null,
  );
}

/**
 * Derive the directory exactly as the backend repository does: select one
 * domain or all 23 (a project scope drops non-project domains), read each
 * domain's busiest day from its own canonical calendar derivation, zero-fill the
 * directory in canonical order and sum the selected peaks into
 * `total_peak_records`. Empty stores yield a zero-filled snapshot; an unknown
 * project yields a 404.
 */
export function deriveWorkspacePeaks(
  seeds: WorkspacePeaksSeeds,
  options: WorkspacePeaksOptions = {},
): WorkspacePeaks {
  if (options.projectId !== undefined && !seeds.projects.some((p) => p.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' was not found.`,
    });
  }

  let selected: readonly WorkspaceDomain[] =
    options.domain !== undefined ? [options.domain] : WORKSPACE_PEAK_DOMAINS;
  if (options.projectId !== undefined) {
    selected = selected.filter((name) => WORKSPACE_PEAKS_PROJECT_SCOPED.has(name));
  }

  const peaks = new Map<WorkspaceDomain, Peak | null>();
  for (const name of selected) {
    const scoped: { readonly projectId: string } | undefined =
      options.projectId !== undefined && WORKSPACE_PEAKS_PROJECT_SCOPED.has(name)
        ? { projectId: options.projectId }
        : undefined;
    const days = domainCalendarDays(name as WorkspaceCalendarDomain, seeds, {
      ...(scoped ?? {}),
      days: ALL_DAYS,
    });
    peaks.set(
      name,
      busiestDay(days.map((day) => ({ day: day.date, count: day.count }))),
    );
  }

  const recorded = [...peaks.values()].filter((peak): peak is Peak => peak !== null);
  const busiest = busiestDay(recorded);
  return {
    peaks: WORKSPACE_PEAK_DOMAINS.map((domain) => ({
      domain,
      peak_day: peaks.get(domain)?.day ?? null,
      peak_count: peaks.get(domain)?.count ?? 0,
    })),
    total_peak_records: recorded.reduce((sum, peak) => sum + peak.count, 0),
    busiest_day: busiest?.day ?? null,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/workspace/peaks` request. */
export function workspacePeaksQueryParams(
  options: WorkspacePeaksOptions = {},
): Record<string, string | number | undefined> {
  return { domain: options.domain, project_id: options.projectId };
}

/** Canonical mirrored wire types, re-exported for the transports and screens. */
export type { WorkspaceDomain } from "./types";
