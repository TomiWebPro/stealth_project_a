/**
 * Authoritative workspace domain-directory derivation + query helpers.
 *
 * The backend (`WorkspaceDomainsRepository`) keeps no second index: `records`
 * is read verbatim from one of the 23 canonical `/{domain}/stats` headlines and
 * `active_days` from the same domain's `/{domain}/calendar` total, so the
 * directory cannot drift from the per-domain views. Every canonical domain is
 * emitted in declaration order with zero-filled counts; `total_domains` counts
 * the selected domains and the two record/day totals are never bounded.
 *
 * Mock mode reproduces that composition by reusing the very same per-domain
 * stats/calendar derivations the live endpoint reads, so parity holds for
 * populated, scoped, filtered, empty and error cases. Validation happens up
 * front with the shared 422 envelope and an unknown project yields a shared 404.
 */

import { ApiError } from "../api/client";
import { domainCalendarDays } from "./workspaceCalendar";
import type { WorkspaceCalendarSeeds } from "./workspaceCalendar";
import { domainHeadline } from "./workspaceStats";
import type { WorkspaceStatsDomain } from "./workspaceStats";
import type {
  WorkspaceCalendarDomain,
  WorkspaceDomain,
  WorkspaceDomains,
} from "./types";

/** Canonical domain order used for the zero-filled directory (mirrors the backend tuple). */
export const WORKSPACE_DOMAINS: readonly WorkspaceDomain[] = [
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

/** Domains whose derivations expose a project axis (the backend `_PROJECT_SCOPED` set). */
export const WORKSPACE_DOMAINS_PROJECT_SCOPED: ReadonlySet<WorkspaceDomain> = new Set([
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

/** Optional filters mirrored from the authoritative `/workspace/domains` endpoint. */
export interface WorkspaceDomainsOptions {
  readonly domain?: WorkspaceDomain;
  readonly projectId?: string;
}

/** All authoritative seed collections the 23 per-domain derivations read from. */
export type WorkspaceDomainsSeeds = WorkspaceCalendarSeeds;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// The domain calendars slice their own pages; an effectively unlimited limit
// yields every active day before the directory reads its whole-scope total.
const ALL_DAYS = 1_000_000_000;

/**
 * Mirror the router's optional enum `domain` and optional-UUID `project_id`
 * validation so mock and live fail identically with the shared normalized 422
 * envelope. An unknown-but-valid project is raised as a normalized 404 by
 * {@link deriveWorkspaceDomains}, matching `ProjectRepository.get_or_raise`.
 */
export function validateWorkspaceDomainsArgs(options: WorkspaceDomainsOptions = {}): void {
  if (options.domain !== undefined && !WORKSPACE_DOMAINS.includes(options.domain)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid workspace domain.",
      details: [
        { field: "domain", message: `domain must be one of ${WORKSPACE_DOMAINS.join(", ")}` },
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

type ProjectScopedOptions = { readonly projectId: string };

/**
 * Read one domain's record count from that domain's own stats derivation and
 * its active-day count from the same domain's calendar derivation — never
 * recompute either. Non-project domains are called without options, exactly as
 * the backend calls their project-agnostic repositories.
 */
function domainCounts(
  domain: WorkspaceDomain,
  seeds: WorkspaceDomainsSeeds,
  scoped: ProjectScopedOptions | undefined,
): { readonly records: number; readonly active_days: number } {
  const records = domainHeadline(domain as WorkspaceStatsDomain, seeds, scoped);
  const dates = domainCalendarDays(domain as WorkspaceCalendarDomain, seeds, {
    ...(scoped ?? {}),
    days: ALL_DAYS,
  }).map((day) => day.date);
  return { records, active_days: new Set(dates).size };
}

/**
 * Derive the directory exactly as the backend repository does: select one
 * domain or all 23 (a project scope drops the non-project domains), read each
 * domain's count from its own canonical stats/calendar derivations, zero-fill
 * the directory in canonical order and sum the selected counts into the totals.
 * Empty stores yield a zero-filled snapshot; an unknown project yields a 404.
 */
export function deriveWorkspaceDomains(
  seeds: WorkspaceDomainsSeeds,
  options: WorkspaceDomainsOptions = {},
): WorkspaceDomains {
  if (options.projectId !== undefined && !seeds.projects.some((p) => p.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' was not found.`,
    });
  }

  let selected: readonly WorkspaceDomain[] =
    options.domain !== undefined ? [options.domain] : WORKSPACE_DOMAINS;
  if (options.projectId !== undefined) {
    selected = selected.filter((name) => WORKSPACE_DOMAINS_PROJECT_SCOPED.has(name));
  }

  const records = new Map<WorkspaceDomain, number>();
  const activeDays = new Map<WorkspaceDomain, number>();
  for (const name of selected) {
    const scoped: ProjectScopedOptions | undefined =
      options.projectId !== undefined && WORKSPACE_DOMAINS_PROJECT_SCOPED.has(name)
        ? { projectId: options.projectId }
        : undefined;
    const counts = domainCounts(name, seeds, scoped);
    records.set(name, counts.records);
    activeDays.set(name, counts.active_days);
  }

  return {
    domains: WORKSPACE_DOMAINS.map((domain) => ({
      domain,
      records: records.get(domain) ?? 0,
      active_days: activeDays.get(domain) ?? 0,
    })),
    total_domains: selected.length,
    total_records: [...records.values()].reduce((sum, count) => sum + count, 0),
    total_active_days: [...activeDays.values()].reduce((sum, count) => sum + count, 0),
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/workspace/domains` request. */
export function workspaceDomainsQueryParams(
  options: WorkspaceDomainsOptions = {},
): Record<string, string | number | undefined> {
  return { domain: options.domain, project_id: options.projectId };
}

/** Canonical mirrored wire types, re-exported for the transports and screens. */
export type { WorkspaceDomain, WorkspaceDomains } from "./types";
