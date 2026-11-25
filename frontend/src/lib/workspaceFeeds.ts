/**
 * Authoritative workspace feed-directory derivation + query helpers.
 *
 * The backend (`WorkspaceFeedsRepository`) keeps no second index: every domain's
 * `total` is read verbatim from that domain's own `/{domain}/feed` whole-scope
 * count and `newest_day` from its `/{domain}/calendar` newest active day, so the
 * directory cannot drift from either view. Every canonical domain is emitted in
 * declaration order with zero-filled values; `total_items` and `latest_day`
 * describe the whole filtered scope and are never bounded.
 *
 * Mock mode reproduces that composition by reusing the very same per-domain
 * feed/calendar derivations the live endpoint reads, so parity holds for
 * populated, scoped, filtered, empty and error cases. Validation happens up
 * front with the shared 422 envelope and an unknown project yields a shared 404.
 *
 * The wire shape mirrors `backend/app/schemas/workspace_feeds.py`; it is declared
 * locally (as with `lib/exports`) so the transport stays decoupled from the
 * parity-checked canonical types index.
 */

import { ApiError } from "../api/client";
import { deriveActivityFeed } from "./activity";
import { deriveAssetFeed } from "./assetFeed";
import { deriveCollaborationFeed } from "./collaborationFeed";
import { deriveCommentFeed } from "./commentFeed";
import { deriveConversationFeed } from "./conversationFeed";
import { deriveEventFeed } from "./eventFeed";
import { deriveExtensionFeed } from "./extensionFeed";
import { deriveJobFeed } from "./jobFeed";
import { deriveLineageFeed } from "./lineageFeed";
import type { MembershipFeedSeeds } from "./membershipFeed";
import { deriveMembershipFeed } from "./membershipFeed";
import type { MessageFeedSeeds } from "./messageFeed";
import { deriveMessageFeed } from "./messageFeed";
import { deriveOrchestrationFeed } from "./orchestrationFeed";
import { deriveOrganizationFeed } from "./organizationFeed";
import { derivePipelineFeed } from "./pipelineFeed";
import { deriveProjectFeed } from "./projectFeed";
import { derivePublishFeed } from "./publishFeed";
import type { JobRetryRecord } from "./retryStats";
import { deriveRetryFeed } from "./retryFeed";
import { deriveSearchFeed } from "./searchFeed";
import type { TagFeedSeeds } from "./tagFeed";
import { deriveTagFeed } from "./tagFeed";
import type { TimelineSeeds } from "./timeline";
import { deriveTimeline } from "./timeline";
import { deriveUploadFeed } from "./uploadFeed";
import { deriveUserFeed } from "./userFeed";
import { deriveVersionFeed } from "./versionFeed";
import { domainCalendarDays } from "./workspaceCalendar";
import type { WorkspaceCalendarSeeds } from "./workspaceCalendar";
import type { WorkspaceCalendarDomain, WorkspaceDomain } from "./types";

/** Canonical domain order used for the zero-filled directory (mirrors the backend tuple). */
export const WORKSPACE_FEED_DOMAINS: readonly WorkspaceDomain[] = [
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

/** Domains whose feed/calendar derivations expose a project axis (the backend `_PROJECT_SCOPED` set). */
export const WORKSPACE_FEEDS_PROJECT_SCOPED: ReadonlySet<WorkspaceDomain> = new Set([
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

/** Feed size and recency of one canonical domain (mirrors `WorkspaceFeedEntry`). */
export interface WorkspaceFeedEntry {
  domain: WorkspaceDomain;
  total: number;
  newest_day?: string | null;
}

/** Zero-filled per-domain feed directory with whole-scope values (mirrors `WorkspaceFeeds`). */
export interface WorkspaceFeeds {
  feeds?: WorkspaceFeedEntry[];
  total_items: number;
  latest_day?: string | null;
  generated_at: string;
}

/** Optional filters mirrored from the authoritative `/workspace/feeds` endpoint. */
export interface WorkspaceFeedsOptions {
  readonly domain?: WorkspaceDomain;
  readonly projectId?: string;
}

/** All authoritative seed collections the 23 per-domain feed/calendar derivations read from. */
export type WorkspaceFeedsSeeds = WorkspaceCalendarSeeds;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Effectively unlimited pages so each derivation's whole-scope `total`/day list is
// read before the directory reads its single headline (matching the backend).
const ALL_ITEMS = 1_000_000_000;
const ALL_DAYS = 1_000_000_000;

/**
 * Mirror the router's optional enum `domain` and optional-UUID `project_id`
 * validation so mock and live fail identically with the shared normalized 422
 * envelope. An unknown-but-valid project is raised as a normalized 404 by
 * {@link deriveWorkspaceFeeds}, matching `ProjectRepository.get_or_raise`.
 */
export function validateWorkspaceFeedsArgs(options: WorkspaceFeedsOptions = {}): void {
  if (options.domain !== undefined && !WORKSPACE_FEED_DOMAINS.includes(options.domain)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid workspace feed domain.",
      details: [
        { field: "domain", message: `domain must be one of ${WORKSPACE_FEED_DOMAINS.join(", ")}` },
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
type FeedOptions = { readonly projectId?: string; readonly limit: number };

/** Options passed to each per-domain feed derivation (unbounded page + project scope when it has one). */
function feedOptions(scoped: ProjectScopedOptions | undefined): FeedOptions {
  return { ...(scoped ?? {}), limit: ALL_ITEMS };
}

/**
 * Read one domain's whole-scope feed total from that domain's own feed derivation
 * — never recompute it. Non-project domains are called without a project scope,
 * exactly as the backend calls their project-agnostic repositories.
 */
function domainFeedTotal(
  domain: WorkspaceDomain,
  seeds: WorkspaceFeedsSeeds,
  scoped: ProjectScopedOptions | undefined,
): number {
  const {
    assets,
    projects,
    conversations,
    messages,
    comments,
    organizations,
    members,
    users,
    extensions,
    pipelineChains,
    relationships,
    presences,
    plans,
    runs,
    jobs,
    uploads,
    events,
    retries,
    versions,
    now,
  } = seeds;
  const options = feedOptions(scoped);
  switch (domain) {
    case "activity":
      return deriveActivityFeed(assets, jobs, comments, options).total;
    case "asset":
      return deriveAssetFeed(assets, projects, now, options).total;
    case "collaboration":
      return deriveCollaborationFeed(presences, comments, projects, now, options).total;
    case "comment":
      return deriveCommentFeed(comments, projects, now, options).total;
    case "conversation":
      return deriveConversationFeed(conversations, messages, projects, now, options).total;
    case "event":
      return deriveEventFeed(events, jobs, projects, now, options).total;
    case "extension":
      return deriveExtensionFeed(extensions, now, options).total;
    case "job":
      return deriveJobFeed(jobs, projects, now, options).total;
    case "lineage":
      return deriveLineageFeed(relationships, assets, projects, now, options).total;
    case "membership": {
      const membershipSeeds: MembershipFeedSeeds = { organizations, users, members, now };
      return deriveMembershipFeed(membershipSeeds, options).total;
    }
    case "message": {
      const messageSeeds: MessageFeedSeeds = { conversations, messages, projects, now };
      return deriveMessageFeed(messageSeeds, options).total;
    }
    case "orchestration":
      return deriveOrchestrationFeed(plans, runs, projects, now, options).total;
    case "organization":
      return deriveOrganizationFeed(organizations, members, projects, now, options).total;
    case "pipeline":
      return derivePipelineFeed(pipelineChains, projects, now, options).total;
    case "project":
      return deriveProjectFeed(projects, organizations, now, options).total;
    case "publish":
      return derivePublishFeed(assets, projects, now, options).total;
    case "retry": {
      const ledger: readonly JobRetryRecord[] = retries;
      return deriveRetryFeed(ledger, jobs, projects, now, options).total;
    }
    case "search":
      return deriveSearchFeed(projects, assets, conversations, now, options).total;
    case "tag": {
      const tagSeeds: TagFeedSeeds = { assets, projects, now };
      return deriveTagFeed(tagSeeds, options).total;
    }
    case "timeline": {
      const timelineSeeds: TimelineSeeds = {
        projects,
        assets,
        jobs,
        conversations,
        messages,
        comments,
        uploads,
        now,
      };
      return deriveTimeline(timelineSeeds, options).total;
    }
    case "upload":
      return deriveUploadFeed(uploads, projects, now, options).total;
    case "user":
      return deriveUserFeed(users, organizations, members, now, options).total;
    case "version":
      return deriveVersionFeed(versions, assets, projects, now, options).total;
  }
}

/**
 * Derive the directory exactly as the backend repository does: select one
 * domain or all 23 (a project scope drops non-project domains), read each
 * domain's total/recency from its own canonical feed/calendar derivations,
 * zero-fill the directory in canonical order and sum the selected totals into
 * `total_items`. Empty stores yield a zero-filled snapshot; an unknown project
 * yields a 404.
 */
export function deriveWorkspaceFeeds(
  seeds: WorkspaceFeedsSeeds,
  options: WorkspaceFeedsOptions = {},
): WorkspaceFeeds {
  if (options.projectId !== undefined && !seeds.projects.some((p) => p.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' was not found.`,
    });
  }

  let selected: readonly WorkspaceDomain[] =
    options.domain !== undefined ? [options.domain] : WORKSPACE_FEED_DOMAINS;
  if (options.projectId !== undefined) {
    selected = selected.filter((name) => WORKSPACE_FEEDS_PROJECT_SCOPED.has(name));
  }

  const totals = new Map<WorkspaceDomain, number>();
  const days = new Map<WorkspaceDomain, string | null>();
  for (const name of selected) {
    const scoped: ProjectScopedOptions | undefined =
      options.projectId !== undefined && WORKSPACE_FEEDS_PROJECT_SCOPED.has(name)
        ? { projectId: options.projectId }
        : undefined;
    totals.set(name, domainFeedTotal(name, seeds, scoped));
    const dayRows = domainCalendarDays(name as WorkspaceCalendarDomain, seeds, {
      ...(scoped ?? {}),
      days: ALL_DAYS,
    });
    days.set(name, dayRows[0]?.date ?? null);
  }

  const latest = [...days.values()].filter((value): value is string => Boolean(value)).sort().pop();
  return {
    feeds: WORKSPACE_FEED_DOMAINS.map((domain) => ({
      domain,
      total: totals.get(domain) ?? 0,
      newest_day: days.get(domain) ?? null,
    })),
    total_items: [...totals.values()].reduce((sum, count) => sum + count, 0),
    latest_day: latest ?? null,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/workspace/feeds` request. */
export function workspaceFeedsQueryParams(
  options: WorkspaceFeedsOptions = {},
): Record<string, string | number | undefined> {
  return { domain: options.domain, project_id: options.projectId };
}

/** Canonical mirrored wire types, re-exported for the transports and screens. */
export type { WorkspaceDomain } from "./types";
