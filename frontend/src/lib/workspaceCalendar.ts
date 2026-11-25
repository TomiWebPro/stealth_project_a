/**
 * Authoritative workspace calendar derivation + query helpers (C690 follow-up).
 *
 * The backend (`WorkspaceCalendarRepository`) keeps no second index: every day
 * bucket comes from a domain's own `/{domain}/calendar` derivation (and through
 * it that domain's authoritative feed/stats), so the unified calendar cannot
 * drift from the per-domain views. Only days with activity are emitted, ordered
 * newest-first by ISO date; `total` counts distinct active days and
 * `total_events` the recorded events before the `days` page, and `by_domain` is a
 * zero-filled whole-scope breakdown. An optional `domain` narrows to one
 * canonical calendar; an optional `project_id` is forwarded only to the calendars
 * with a project axis (non-project domains are skipped, matching the backend).
 *
 * `lib/workspaceCalendar` reproduces that composition from the shared mock seeds
 * by calling the same 23 canonical per-domain calendar derivations with an
 * effectively unlimited limit, so mock mode stays at parity with live
 * `/workspace/calendar` and the parity guard can drive both transports over
 * identical fixtures. Validation happens up front with the shared 422 envelope.
 */

import { ApiError } from "../api/client";
import { deriveActivityCalendar } from "./activityCalendar";
import { deriveAssetCalendar } from "./assetCalendar";
import { deriveCollaborationCalendar } from "./collaborationCalendar";
import { deriveCommentCalendar } from "./commentCalendar";
import { deriveConversationCalendar } from "./conversationCalendar";
import { deriveEventCalendar } from "./eventCalendar";
import { deriveExtensionCalendar } from "./extensionCalendar";
import { deriveJobCalendar } from "./jobCalendar";
import { deriveLineageCalendar } from "./lineageCalendar";
import { deriveMembershipCalendar } from "./membershipCalendar";
import { deriveMessageCalendar } from "./messageCalendar";
import { deriveOrganizationCalendar } from "./organizationCalendar";
import { deriveOrchestrationCalendar } from "./orchestrationCalendar";
import { derivePipelineCalendar } from "./pipelineCalendar";
import { deriveProjectCalendar } from "./projectCalendar";
import { derivePublishCalendar } from "./publishCalendar";
import { deriveRetryCalendar } from "./retryCalendar";
import { deriveSearchCalendar } from "./searchCalendar";
import { deriveTagCalendar } from "./tagCalendar";
import { deriveTimelineCalendar } from "./timelineCalendar";
import { deriveUploadCalendar } from "./uploadCalendar";
import { deriveUserCalendar } from "./userCalendar";
import { deriveVersionCalendar } from "./versionCalendar";
import type { OrganizationMemberRecord } from "./organizationStats";
import type { PipelineChainRecord } from "./pipelineStats";
import type { AssetRelationshipRecord } from "./lineageStats";
import type { UploadFeedRecord } from "./uploadFeed";
import type { AssetVersionFeedRecord } from "./versionFeed";
import type { MessageCalendarSeeds } from "./messageCalendar";
import type { ExtensionCalendarSeeds } from "./extensionCalendar";
import type { MembershipCalendarSeeds } from "./membershipCalendar";
import type { TimelineSeeds } from "./timeline";
import type { TagCalendarSeeds } from "./tagCalendar";
import type {
  Asset,
  Comment,
  Conversation,
  Extension,
  Job,
  JobEvent,
  Message,
  Organization,
  OrchestrationPlan,
  OrchestrationRun,
  Presence,
  Project,
  User,
  WorkspaceCalendar,
  WorkspaceCalendarDay,
  WorkspaceCalendarDomain,
  WorkspaceCalendarDomainCount,
} from "./types";

/** Canonical domain order used for every zero-filled breakdown (mirrors the backend tuple). */
export const WORKSPACE_CALENDAR_DOMAINS: readonly WorkspaceCalendarDomain[] = [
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

/** Domains whose calendar exposes a project axis (the backend `_PROJECT_SCOPED` set). */
export const WORKSPACE_CALENDAR_PROJECT_SCOPED: ReadonlySet<WorkspaceCalendarDomain> = new Set([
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

/** Optional filters/page bound mirrored from the authoritative `/workspace/calendar` endpoint. */
export interface WorkspaceCalendarOptions {
  readonly domain?: WorkspaceCalendarDomain;
  readonly projectId?: string;
  readonly days?: number;
}

/** All authoritative seed collections the 23 per-domain calendars read from. */
export interface WorkspaceCalendarSeeds {
  readonly assets: readonly Asset[];
  readonly projects: readonly Project[];
  readonly conversations: readonly Conversation[];
  readonly messages: readonly Message[];
  readonly comments: readonly Comment[];
  readonly organizations: readonly Organization[];
  readonly members: readonly OrganizationMemberRecord[];
  readonly users: readonly User[];
  readonly extensions: readonly Extension[];
  readonly pipelineChains: readonly PipelineChainRecord[];
  readonly relationships: readonly AssetRelationshipRecord[];
  readonly presences: readonly Presence[];
  readonly plans: readonly OrchestrationPlan[];
  readonly runs: readonly OrchestrationRun[];
  readonly jobs: readonly Job[];
  readonly uploads: readonly UploadFeedRecord[];
  readonly events: readonly JobEvent[];
  readonly retries: readonly { readonly job_id: string }[];
  readonly versions: readonly AssetVersionFeedRecord[];
  readonly now: string;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const DEFAULT_WORKSPACE_CALENDAR_DAYS = 30;
export const MAX_WORKSPACE_CALENDAR_DAYS = 365;
// The domain calendars slice their own pages; the repository has no cap, so an
// effectively unlimited limit yields every active day before the router's page.
const ALL_DAYS = 1_000_000_000;

/**
 * Mirror the router's optional enum `domain`, optional-UUID `project_id` and
 * bounded `days` (ge=1, le=365) validation so mock and live fail identically with
 * the shared normalized 422 envelope. An unknown-but-valid project is not handled
 * here — it yields a normalized 404 in the fetch, matching the backend's
 * `ProjectRepository.get_or_raise` guard.
 */
export function validateWorkspaceCalendarArgs(options: WorkspaceCalendarOptions = {}): void {
  if (options.domain !== undefined && !WORKSPACE_CALENDAR_DOMAINS.includes(options.domain)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid workspace calendar domain.",
      details: [
        { field: "domain", message: `domain must be one of ${WORKSPACE_CALENDAR_DOMAINS.join(", ")}` },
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
  if (
    options.days !== undefined &&
    (!Number.isInteger(options.days) || options.days < 1 || options.days > MAX_WORKSPACE_CALENDAR_DAYS)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Calendar day count must be between 1 and 365.",
      details: [{ field: "days", message: "days must be between 1 and 365" }],
    });
  }
}

/** Options passed to each per-domain calendar: unlimited page plus project scope when it has one. */
function domainOptions(
  domain: WorkspaceCalendarDomain,
  projectId: string | undefined,
): { projectId?: string; limit: number } {
  return {
    ...(projectId !== undefined && WORKSPACE_CALENDAR_PROJECT_SCOPED.has(domain)
      ? { projectId }
      : {}),
    limit: ALL_DAYS,
  };
}

/** The per-domain day buckets the backend reads through each `/{domain}/calendar` repository. */
export function domainCalendarDays(
  domain: WorkspaceCalendarDomain,
  seeds: WorkspaceCalendarSeeds,
  options: WorkspaceCalendarOptions,
): readonly { readonly date: string; readonly count: number }[] {
  const scoped = domainOptions(domain, options.projectId);
  switch (domain) {
    case "activity":
      return (
        deriveActivityCalendar(seeds.assets, seeds.jobs, seeds.comments, seeds.now, scoped).days ?? []
      );
    case "asset":
      return deriveAssetCalendar(seeds.assets, seeds.projects, seeds.now, scoped).days ?? [];
    case "collaboration":
      return (
        deriveCollaborationCalendar(
          seeds.presences,
          seeds.comments,
          seeds.projects,
          seeds.now,
          scoped,
        ).days ?? []
      );
    case "comment":
      return deriveCommentCalendar(seeds.comments, seeds.projects, seeds.now, scoped).days ?? [];
    case "conversation":
      return (
        deriveConversationCalendar(
          seeds.conversations,
          seeds.messages,
          seeds.projects,
          seeds.now,
          scoped,
        ).days ?? []
      );
    case "event":
      return (
        deriveEventCalendar(seeds.events, seeds.jobs, seeds.projects, seeds.now, scoped).days ?? []
      );
    case "extension": {
      const extensionSeeds: ExtensionCalendarSeeds = { extensions: seeds.extensions, now: seeds.now };
      return deriveExtensionCalendar(extensionSeeds, scoped).days ?? [];
    }
    case "job":
      return deriveJobCalendar(seeds.jobs, seeds.projects, seeds.now, scoped).days ?? [];
    case "lineage":
      return (
        deriveLineageCalendar(
          seeds.relationships,
          seeds.assets,
          seeds.projects,
          seeds.now,
          scoped,
        ).days ?? []
      );
    case "membership": {
      const membershipSeeds: MembershipCalendarSeeds = {
        organizations: seeds.organizations,
        users: seeds.users,
        members: seeds.members,
        now: seeds.now,
      };
      return deriveMembershipCalendar(membershipSeeds, scoped).days ?? [];
    }
    case "message": {
      const messageSeeds: MessageCalendarSeeds = {
        conversations: seeds.conversations,
        messages: seeds.messages,
        projects: seeds.projects,
        now: seeds.now,
      };
      return deriveMessageCalendar(messageSeeds, scoped).days ?? [];
    }
    case "orchestration":
      return (
        deriveOrchestrationCalendar(
          seeds.plans,
          seeds.runs,
          seeds.projects,
          seeds.now,
          scoped,
        ).days ?? []
      );
    case "organization":
      return (
        deriveOrganizationCalendar(
          seeds.organizations,
          seeds.members,
          seeds.projects,
          seeds.now,
          scoped,
        ).days ?? []
      );
    case "pipeline":
      return derivePipelineCalendar(seeds.pipelineChains, seeds.projects, seeds.now, scoped).days ?? [];
    case "project":
      return deriveProjectCalendar(seeds.projects, seeds.organizations, seeds.now, scoped).days ?? [];
    case "publish":
      return derivePublishCalendar(seeds.assets, seeds.projects, seeds.now, scoped).days ?? [];
    case "retry":
      return deriveRetryCalendar(seeds.retries, seeds.jobs, seeds.projects, seeds.now, scoped).days ?? [];
    case "search":
      return (
        deriveSearchCalendar(
          seeds.projects,
          seeds.assets,
          seeds.conversations,
          seeds.now,
          scoped,
        ).days ?? []
      );
    case "tag": {
      const tagSeeds: TagCalendarSeeds = {
        assets: seeds.assets,
        projects: seeds.projects,
        now: seeds.now,
      };
      return deriveTagCalendar(tagSeeds, scoped).days ?? [];
    }
    case "timeline": {
      const timelineSeeds: TimelineSeeds = {
        projects: seeds.projects,
        assets: seeds.assets,
        jobs: seeds.jobs,
        conversations: seeds.conversations,
        messages: seeds.messages,
        comments: seeds.comments,
        uploads: seeds.uploads,
        now: seeds.now,
      };
      return deriveTimelineCalendar(timelineSeeds, scoped).days ?? [];
    }
    case "upload":
      return deriveUploadCalendar(seeds.uploads, seeds.projects, seeds.now, scoped).days ?? [];
    case "user":
      return (
        deriveUserCalendar(seeds.users, seeds.organizations, seeds.members, seeds.now, scoped).days ?? []
      );
    case "version":
      return (
        deriveVersionCalendar(
          seeds.versions,
          seeds.assets,
          seeds.projects,
          seeds.now,
          scoped,
        ).days ?? []
      );
  }
}

/**
 * Derive the unified workspace calendar exactly as the backend repository does:
 * select one domain or all 23 (a project scope drops the non-project domains),
 * sum each domain's active days into a per-day/per-domain matrix, zero-fill the
 * domain breakdown in canonical order, emit only active days newest-first and
 * bound only the day page. `total` (distinct active days) and `total_events`
 * (recorded events) count the whole filtered scope, never the page.
 */
export function deriveWorkspaceCalendar(
  seeds: WorkspaceCalendarSeeds,
  options: WorkspaceCalendarOptions = {},
): WorkspaceCalendar {
  const { days: pageDays = DEFAULT_WORKSPACE_CALENDAR_DAYS } = options;
  let selected: readonly WorkspaceCalendarDomain[] =
    options.domain !== undefined ? [options.domain] : WORKSPACE_CALENDAR_DOMAINS;
  if (options.projectId !== undefined) {
    selected = selected.filter((name) => WORKSPACE_CALENDAR_PROJECT_SCOPED.has(name));
  }

  const perDay = new Map<string, Map<string, number>>();
  const domainTotals = new Map<string, number>();
  for (const name of selected) {
    for (const day of domainCalendarDays(name, seeds, options)) {
      let dayDomains = perDay.get(day.date);
      if (dayDomains === undefined) {
        dayDomains = new Map<string, number>();
        perDay.set(day.date, dayDomains);
      }
      dayDomains.set(name, (dayDomains.get(name) ?? 0) + day.count);
      domainTotals.set(name, (domainTotals.get(name) ?? 0) + day.count);
    }
  }

  const byDomain: WorkspaceCalendarDomainCount[] = WORKSPACE_CALENDAR_DOMAINS.map((domain) => ({
    domain,
    count: domainTotals.get(domain) ?? 0,
  }));

  const dayRows: WorkspaceCalendarDay[] = [...perDay.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, counts]) => ({
      date,
      count: [...counts.values()].reduce((sum, n) => sum + n, 0),
      by_domain: WORKSPACE_CALENDAR_DOMAINS.map((domain) => ({
        domain,
        count: counts.get(domain) ?? 0,
      })),
    }));

  return {
    days: dayRows.slice(0, pageDays),
    total: dayRows.length,
    total_events: [...domainTotals.values()].reduce((sum, n) => sum + n, 0),
    by_domain: byDomain,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/workspace/calendar` request. */
export function workspaceCalendarQueryParams(
  options: WorkspaceCalendarOptions = {},
): Record<string, string | number | undefined> {
  return { domain: options.domain, project_id: options.projectId, days: options.days };
}
