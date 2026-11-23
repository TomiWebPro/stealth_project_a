/**
 * Display models for the authoritative workspace command-center overview
 * (C581/C583/C584 follow-up). Every value rendered by `WorkspaceOverviewPanel`
 * is derived here from the raw `WorkspaceOverview` payload so empty, partial,
 * scoped and populated states stay consistent across mock and live transports
 * and the JSX stays free of inline derivation.
 *
 * All helpers tolerate `undefined` (query not settled / failed) and return
 * zero-filled, render-safe values. The activity, health and time formatters are
 * reused from the canonical feature helpers so this view cannot drift from the
 * standalone activity feed / workspace health panels.
 */

import { activityFeedItems, activityFeedSummary, type ActivityFeedItem } from "../activity/activityHelpers";
import { formatRelative } from "../home/format";
import { DEFAULT_RECENT_LIMIT, type WorkspaceOverviewOptions } from "../../lib/workspaceOverview";
import type { ActivityEvent, WorkspaceOverview } from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import {
  hasWorkspaceHealthData,
  workspaceHealthStorageModel,
  workspaceReadiness,
  type WorkspaceReadiness,
  type WorkspaceStorageModel,
} from "./workspaceHealthHelpers";

export { DEFAULT_RECENT_LIMIT } from "../../lib/workspaceOverview";
export { workspaceReadiness } from "./workspaceHealthHelpers";
export { activityFeedItems } from "../activity/activityHelpers";

/** Page-size chips for the bounded recent-activity list (all within 1..50). */
export const WORKSPACE_OVERVIEW_RECENT_LIMITS: readonly number[] = [5, 10, 20];

/** Hook query options from the active project scope and recent-page chip. */
export function buildWorkspaceOverviewOptions(
  projectId?: string,
  recentLimit: number = DEFAULT_RECENT_LIMIT,
): WorkspaceOverviewOptions {
  return {
    ...(projectId ? { projectId } : {}),
    recentLimit,
  };
}

function count(value: number | undefined): number {
  return Number.isFinite(value) ? Math.max(0, value as number) : 0;
}

function percent(value: number): number {
  return Number.isFinite(value) ? Math.round(value * 100) : 0;
}

export interface WorkspaceOverviewScope {
  /** Friendly label for the snapshot scope. */
  readonly label: string;
  /** Project id when the snapshot is project-scoped, otherwise `null`. */
  readonly projectId: string | null;
  readonly workspaceWide: boolean;
}

/** Scope label derived from the optional project identity on the snapshot. */
export function workspaceOverviewScope(overview?: WorkspaceOverview): WorkspaceOverviewScope {
  const projectId = overview?.project_id ?? null;
  if (!projectId) {
    return { label: "Whole workspace", projectId: null, workspaceWide: true };
  }
  return {
    label: overview?.project_name?.trim() || "Selected project",
    projectId,
    workspaceWide: false,
  };
}

export interface WorkspaceOverviewCountCard {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
  readonly tone: BadgeTone;
}

/** Six zero-filled whole-scope entity count cards from the authoritative counts. */
export function workspaceOverviewCountCards(
  overview?: WorkspaceOverview,
): WorkspaceOverviewCountCard[] {
  const counts = overview?.counts;
  const projects = count(counts?.projects);
  const assets = count(counts?.assets);
  const conversations = count(counts?.conversations);
  const jobs = count(counts?.jobs);
  const comments = count(counts?.comments);
  const extensions = count(counts?.enabled_extensions);
  const scoped = overview?.project_id != null;

  return [
    {
      key: "projects",
      label: "Projects",
      value: String(projects),
      hint: scoped ? "Projects in scope" : "Projects in the workspace",
      tone: projects > 0 ? "info" : "neutral",
    },
    {
      key: "assets",
      label: "Live assets",
      value: String(assets),
      hint: "Deleted assets excluded",
      tone: assets > 0 ? "info" : "neutral",
    },
    {
      key: "conversations",
      label: "Conversations",
      value: String(conversations),
      hint: "Studio discussions",
      tone: conversations > 0 ? "accent" : "neutral",
    },
    {
      key: "jobs",
      label: "Jobs",
      value: String(jobs),
      hint: "Queued, running and finished",
      tone: jobs > 0 ? "accent" : "neutral",
    },
    {
      key: "comments",
      label: "Comments",
      value: String(comments),
      hint: "Collaboration notes",
      tone: comments > 0 ? "info" : "neutral",
    },
    {
      key: "extensions",
      label: "Enabled extensions",
      value: String(extensions),
      hint: "Workspace-wide capability",
      tone: extensions > 0 ? "success" : "neutral",
    },
  ];
}

/** Compact, canonical health readout reusing the workspace-health derivation. */
export function workspaceOverviewHealthSummary(overview?: WorkspaceOverview): string {
  const health = overview?.health;
  const available = count(health?.providers?.available);
  const providerTotal = count(health?.providers?.total);
  const active = count(health?.jobs?.active);
  const usedPercent = percent(health?.storage?.utilization ?? 0);
  const enabled = count(health?.extensions?.enabled);
  return `${available}/${providerTotal} providers available · ${active} active jobs · ${usedPercent}% storage used · ${enabled} extensions enabled`;
}

/** Storage-versus-quota bar model reused from the canonical health helpers. */
export function workspaceOverviewStorage(overview?: WorkspaceOverview): WorkspaceStorageModel {
  return workspaceHealthStorageModel(overview?.health);
}

/** Readiness badge model reused from the canonical health helpers. */
export function workspaceOverviewReadiness(overview?: WorkspaceOverview): WorkspaceReadiness {
  return workspaceReadiness(overview?.health);
}

/** Bounded newest-first activity rows mapped through the canonical feed helper. */
export function workspaceOverviewActivityRows(
  overview?: WorkspaceOverview,
  now: number = Date.now(),
): readonly ActivityFeedItem[] {
  const events: readonly ActivityEvent[] = overview?.recent_activity ?? [];
  return activityFeedItems({ events: [...events], total: events.length }, now);
}

/** Header summary derived from the visible rows (no unbounded total on this view). */
export function workspaceOverviewActivitySummary(
  rows: readonly ActivityFeedItem[],
): string {
  return activityFeedSummary(rows);
}

/** True when the snapshot carries any entity, health signal or recent activity. */
export function hasWorkspaceOverviewData(overview?: WorkspaceOverview): boolean {
  if (!overview) return false;
  const counts = overview.counts;
  return (
    count(counts?.projects) > 0 ||
    count(counts?.assets) > 0 ||
    count(counts?.conversations) > 0 ||
    count(counts?.jobs) > 0 ||
    count(counts?.comments) > 0 ||
    count(counts?.enabled_extensions) > 0 ||
    (overview.recent_activity?.length ?? 0) > 0 ||
    hasWorkspaceHealthData(overview.health)
  );
}

/** Compact relative "generated at" label for the snapshot footer. */
export function workspaceOverviewGeneratedAtLabel(
  overview?: WorkspaceOverview,
  now: number = Date.now(),
): string {
  return formatRelative(overview?.generated_at ?? "", now);
}
