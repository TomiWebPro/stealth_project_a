/**
 * Authoritative workspace statistics rollup derivation + query helpers (C698
 * follow-up).
 *
 * The backend (`WorkspaceStatsRepository`) keeps no second index: every headline
 * count is read verbatim from one of the 23 canonical `/{domain}/stats`
 * derivations, so the rollup cannot drift from the per-domain snapshots.
 * `by_domain` is zero-filled in canonical order and `total` sums the selected
 * headline counts. An optional `domain` narrows to one domain; an optional
 * `project_id` validates the project (shared 404) and is forwarded only to the
 * domains with a project axis (the org/global domains are skipped, matching the
 * workspace calendar rollup). A malformed id/domain uses the shared 422 envelope.
 *
 * Mock mode reproduces that composition from the same authoritative seeds and
 * the very same per-domain derivations the live endpoint reads, so parity holds
 * for populated, scoped, filtered, empty and error cases.
 */

import { ApiError } from "../api/client";
import { deriveActivityStats } from "./activityStats";
import { deriveAssetStats } from "./assetStats";
import { deriveCollaborationStats } from "./collaborationStats";
import { deriveCommentStats } from "./commentStats";
import { deriveConversationStats } from "./conversationStats";
import { deriveEventStats } from "./eventStats";
import { deriveExtensionStats } from "./extensionStats";
import { deriveJobStats } from "./jobStats";
import { deriveLineageStats } from "./lineageStats";
import type { MembershipStatsSeeds } from "./membershipStats";
import { deriveMembershipStats } from "./membershipStats";
import type { MessageStatsSeeds } from "./messageStats";
import { deriveMessageStats } from "./messageStats";
import { deriveOrchestrationStats } from "./orchestrationStats";
import { deriveOrganizationStats } from "./organizationStats";
import { derivePipelineStats } from "./pipelineStats";
import { deriveProjectStats } from "./projectStats";
import { derivePublishStats } from "./publishStats";
import type { JobRetryRecord } from "./retryStats";
import { deriveRetryStats } from "./retryStats";
import { deriveSearchStats } from "./searchStats";
import type { TagStatsSeeds } from "./tagStats";
import { deriveTagStats } from "./tagStats";
import { deriveTimelineStats } from "./timelineStats";
import type { TimelineSeeds } from "./timeline";
import { deriveUploadStats } from "./uploadStats";
import type { UserStatsSeeds } from "./userStats";
import { deriveUserStats } from "./userStats";
import { deriveVersionStats } from "./versionStats";
import type { WorkspaceCalendarSeeds } from "./workspaceCalendar";
import type { WorkspaceStats, WorkspaceStatsDomain } from "./types";

/** Canonical domain order used for the zero-filled breakdown (mirrors the backend tuple). */
export const WORKSPACE_STATS_DOMAINS: readonly WorkspaceStatsDomain[] = [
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

/** Domains whose stats derivation exposes a project axis (the backend `_PROJECT_SCOPED` set). */
export const WORKSPACE_STATS_PROJECT_SCOPED: ReadonlySet<WorkspaceStatsDomain> = new Set([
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

/** Optional filters mirrored from the authoritative `/workspace/stats` endpoint. */
export interface WorkspaceStatsOptions {
  readonly domain?: WorkspaceStatsDomain;
  readonly projectId?: string;
}

/** All authoritative seed collections the 23 per-domain stats derivations read from. */
export type WorkspaceStatsSeeds = WorkspaceCalendarSeeds;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional enum `domain` and optional-UUID `project_id`
 * validation so mock and live fail identically with the shared normalized 422
 * envelope. An unknown-but-valid project is raised as a normalized 404 by
 * {@link deriveWorkspaceStats}, matching `ProjectRepository.get_or_raise`.
 */
export function validateWorkspaceStatsArgs(options: WorkspaceStatsOptions = {}): void {
  if (options.domain !== undefined && !WORKSPACE_STATS_DOMAINS.includes(options.domain)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid workspace stats domain.",
      details: [
        { field: "domain", message: `domain must be one of ${WORKSPACE_STATS_DOMAINS.join(", ")}` },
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

type ProjectScopedStatsOptions = { readonly projectId: string };

/**
 * Read one domain's headline count from that domain's own stats derivation —
 * never recompute it. Non-project domains are called without options, exactly
 * as the backend calls their project-agnostic repositories.
 */
export function domainHeadline(
  domain: WorkspaceStatsDomain,
  seeds: WorkspaceStatsSeeds,
  scoped: ProjectScopedStatsOptions | undefined,
): number {
  const { assets, projects, conversations, messages, comments, organizations, members, users } = seeds;
  switch (domain) {
    case "activity":
      return deriveActivityStats(assets, seeds.jobs, comments, seeds.now, scoped).total_events;
    case "asset":
      return deriveAssetStats(assets, seeds.now, scoped).total;
    case "collaboration":
      return deriveCollaborationStats(seeds.presences, comments, seeds.now, scoped).total_comments;
    case "comment":
      return deriveCommentStats(comments, seeds.now, scoped).total_comments;
    case "conversation":
      return deriveConversationStats(conversations, messages, seeds.now, scoped).total_conversations;
    case "event":
      return deriveEventStats(seeds.events, seeds.jobs, seeds.now, scoped).total_events;
    case "extension":
      return deriveExtensionStats(seeds.extensions, seeds.now).total_registered;
    case "job":
      return deriveJobStats(seeds.jobs, seeds.now, scoped).total;
    case "lineage":
      return deriveLineageStats(
        seeds.relationships as Parameters<typeof deriveLineageStats>[0],
        assets,
        seeds.now,
        scoped,
      ).total_relationships;
    case "membership": {
      const membershipSeeds: MembershipStatsSeeds = {
        organizations,
        members: members as MembershipStatsSeeds["members"],
        now: seeds.now,
      };
      return deriveMembershipStats(membershipSeeds).total_memberships;
    }
    case "message": {
      const messageSeeds: MessageStatsSeeds = {
        conversations,
        messages,
        projects,
        now: seeds.now,
      };
      return deriveMessageStats(messageSeeds, scoped).total;
    }
    case "orchestration":
      return deriveOrchestrationStats(seeds.plans, seeds.runs, seeds.now, scoped).total_runs;
    case "organization":
      return deriveOrganizationStats(
        organizations,
        members as Parameters<typeof deriveOrganizationStats>[1],
        users,
        seeds.now,
      ).total_organizations;
    case "pipeline":
      return derivePipelineStats(seeds.pipelineChains, seeds.now, scoped).total_chains;
    case "project":
      return deriveProjectStats(projects, assets, conversations, seeds.jobs, seeds.now).total;
    case "publish":
      return derivePublishStats(assets, seeds.now, scoped).total_published;
    case "retry": {
      const retries: readonly JobRetryRecord[] = seeds.retries;
      return deriveRetryStats(retries, seeds.jobs, seeds.now, scoped).total_retries;
    }
    case "search":
      return deriveSearchStats(projects, assets, conversations, seeds.now, scoped).total_documents;
    case "tag": {
      const tagSeeds: TagStatsSeeds = { assets, projects, now: seeds.now };
      return deriveTagStats(tagSeeds, scoped).total_tags;
    }
    case "timeline": {
      const timelineSeeds: TimelineSeeds = {
        projects,
        assets,
        jobs: seeds.jobs,
        conversations,
        messages,
        comments,
        uploads: seeds.uploads,
        now: seeds.now,
      };
      return deriveTimelineStats(timelineSeeds, scoped).total_entries;
    }
    case "upload":
      return deriveUploadStats(seeds.uploads, seeds.now, scoped).total_tickets;
    case "user": {
      const userSeeds: UserStatsSeeds = {
        users,
        organizations,
        members: members as UserStatsSeeds["members"],
        now: seeds.now,
      };
      return deriveUserStats(userSeeds).total_users;
    }
    case "version":
      return deriveVersionStats(seeds.versions, assets, seeds.now, scoped).total_versions;
  }
}

/**
 * Derive the rollup exactly as the backend repository does: select one domain
 * or all 23 (a project scope drops the non-project domains), read each domain's
 * headline from its own canonical stats derivation, zero-fill the breakdown in
 * canonical order and sum the selected counts into `total`. Empty stores yield
 * a zero-filled snapshot; an unknown project yields the shared 404.
 */
export function deriveWorkspaceStats(
  seeds: WorkspaceStatsSeeds,
  options: WorkspaceStatsOptions = {},
): WorkspaceStats {
  if (options.projectId !== undefined && !seeds.projects.some((p) => p.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' was not found.`,
    });
  }

  let selected: readonly WorkspaceStatsDomain[] =
    options.domain !== undefined ? [options.domain] : WORKSPACE_STATS_DOMAINS;
  if (options.projectId !== undefined) {
    selected = selected.filter((name) => WORKSPACE_STATS_PROJECT_SCOPED.has(name));
  }

  const counts = new Map<WorkspaceStatsDomain, number>();
  for (const name of selected) {
    const scoped: ProjectScopedStatsOptions | undefined =
      options.projectId !== undefined && WORKSPACE_STATS_PROJECT_SCOPED.has(name)
        ? { projectId: options.projectId }
        : undefined;
    counts.set(name, domainHeadline(name, seeds, scoped));
  }

  return {
    by_domain: WORKSPACE_STATS_DOMAINS.map((domain) => ({
      domain,
      count: counts.get(domain) ?? 0,
    })),
    total: [...counts.values()].reduce((sum, count) => sum + count, 0),
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/workspace/stats` request. */
export function workspaceStatsQueryParams(
  options: WorkspaceStatsOptions = {},
): Record<string, string | number | undefined> {
  return { domain: options.domain, project_id: options.projectId };
}

/** Canonical mirrored wire types, re-exported for the transports and screens. */
export type { WorkspaceStats, WorkspaceStatsDomain } from "./types";
