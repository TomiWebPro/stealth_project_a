/**
 * Display models for the authoritative single timeline-entry overview
 * (C374/C376/C377 follow-up). Every value rendered by `TimelineOverviewPanel` is
 * derived here from the raw `TimelineOverview` snapshot so loading/error/missing/
 * empty/populated states stay consistent across mock and live transports and the
 * JSX stays free of inline derivation.
 *
 * All helpers tolerate `undefined` (query not settled / error / unknown entry)
 * and return zero-filled, render-safe values. The picker mirrors the newest-first
 * order of the authoritative `useTimeline` feed, the entry-key composite is the
 * exact `<kind>:<uuid>` the overview endpoint resolves, and the per-kind
 * distribution reuses the canonical `timelineKindStatRows` projection so this
 * view cannot drift from the timeline feed/stats views. The backend keeps no
 * second index: it derives this snapshot from the very same cross-domain stream.
 */

import type { TimelineOverviewOptions } from "../../lib/timelineOverview";
import type {
  Timeline,
  TimelineEntry,
  TimelineKind,
  TimelineOverview,
  TimelineStats,
  TimelineTone,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import { TIMELINE_KIND_LABELS } from "./timelineHelpers";
import { timelineKindStatRows, type TimelineKindStatRow } from "./timelineStatsHelpers";

/** Page-size chips offered above the sibling list. */
export const TIMELINE_OVERVIEW_LIMITS: readonly number[] = [5, 10, 25];

/** Default bound for the bounded sibling page (counts are never bounded). */
export const DEFAULT_TIMELINE_OVERVIEW_RECENT_LIMIT = 5;

/** Maximum feed rows used to build the picker (mirrors the feed's HTTP page cap). */
export const TIMELINE_OVERVIEW_PICKER_LIMIT = 100;

/** `TimelineTone` intentionally mirrors `BadgeTone` one-to-one. */
const BADGE_TONE: Readonly<Record<TimelineTone, BadgeTone>> = {
  neutral: "neutral",
  accent: "accent",
  success: "success",
  warning: "warning",
  danger: "danger",
  info: "info",
};

/** Per-kind badge tone, matching the canonical timeline stats projection. */
const KIND_TONE: Readonly<Record<TimelineKind, BadgeTone>> = {
  project: "accent",
  asset: "info",
  job: "warning",
  conversation: "success",
  message: "neutral",
  comment: "accent",
  upload: "neutral",
};

const NO_DETAIL = "—";
const UNKNOWN_KIND = "Event";

function nonNegativeCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.trunc(value)
    : 0;
}

/** Hook query options for the bounded sibling page. */
export function buildTimelineOverviewOptions(
  recentLimit: number = DEFAULT_TIMELINE_OVERVIEW_RECENT_LIMIT,
): TimelineOverviewOptions {
  return { recentLimit };
}

/** Hook query options for the authoritative entry picker feed. */
export function buildTimelinePickerOptions(projectId?: string) {
  return {
    limit: TIMELINE_OVERVIEW_PICKER_LIMIT,
    ...(projectId ? { projectId } : {}),
  };
}

/** Short relative label for a timestamp, or "" when absent. */
export function timelineOverviewRelativeLabel(
  value?: string | null,
  now: number = Date.now(),
): string {
  if (!value) return "";
  return formatRelative(value, now);
}

/** Relative label for when the snapshot was generated (footer), or "". */
export function timelineOverviewGeneratedAtLabel(
  overview?: TimelineOverview | null,
  now: number = Date.now(),
): string {
  return timelineOverviewRelativeLabel(overview?.generated_at, now);
}

/** Human label for a canonical timeline kind, tolerant of an unexpected wire value. */
export function timelineOverviewKindLabel(kind?: TimelineKind | null): string {
  return kind ? (TIMELINE_KIND_LABELS[kind] ?? UNKNOWN_KIND) : UNKNOWN_KIND;
}

/** Badge tone for a timeline kind. */
export function timelineOverviewKindTone(kind?: TimelineKind | null): BadgeTone {
  return kind ? (KIND_TONE[kind] ?? "neutral") : "neutral";
}

/** Badge tone for the entry's own coarse semantic tone. */
export function timelineOverviewTone(tone?: TimelineTone | null): BadgeTone {
  return tone ? (BADGE_TONE[tone] ?? "neutral") : "neutral";
}

/** Entry count in the selected entry's project, zero-filled. */
export function timelineOverviewProjectEntries(overview?: TimelineOverview | null): number {
  return nonNegativeCount(overview?.counts?.project_entries);
}

/** Distinct kinds present in the selected entry's project, zero-filled. */
export function timelineOverviewProjectKinds(overview?: TimelineOverview | null): number {
  return nonNegativeCount(overview?.counts?.project_kinds);
}

/** Whole-workspace entry count (never bounded by the sibling page), zero-filled. */
export function timelineOverviewWorkspaceEntries(overview?: TimelineOverview | null): number {
  return nonNegativeCount(overview?.counts?.workspace_entries);
}

/** Header identity: kind, semantic tone, label/detail, project and recency. */
export interface TimelineOverviewIdentity {
  readonly kindLabel: string;
  readonly kindTone: BadgeTone;
  readonly tone: BadgeTone;
  readonly label: string;
  readonly detail: string;
  readonly projectLabel: string;
  readonly relativeTime: string;
}

export function timelineOverviewIdentity(
  overview?: TimelineOverview | null,
  now: number = Date.now(),
): TimelineOverviewIdentity {
  return {
    kindLabel: timelineOverviewKindLabel(overview?.kind),
    kindTone: timelineOverviewKindTone(overview?.kind),
    tone: timelineOverviewTone(overview?.tone),
    label: overview?.label || NO_DETAIL,
    detail: overview?.detail || "",
    projectLabel: overview?.project_name || "",
    relativeTime: timelineOverviewRelativeLabel(overview?.occurred_at, now),
  };
}

export interface TimelineOverviewStat {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

/** The four headline counters, in a stable display order. */
export function timelineOverviewStatRows(overview?: TimelineOverview | null): TimelineOverviewStat[] {
  return [
    {
      key: "project-entries",
      label: "Project entries",
      value: String(timelineOverviewProjectEntries(overview)),
      hint: "In this entry's project",
    },
    {
      key: "active-kinds",
      label: "Active kinds",
      value: String(timelineOverviewProjectKinds(overview)),
      hint: "Domains in this project",
    },
    {
      key: "workspace-entries",
      label: "Workspace entries",
      value: String(timelineOverviewWorkspaceEntries(overview)),
      hint: "Across every project",
    },
    {
      key: "page",
      label: "Siblings shown",
      value: String(overview?.recent_entries?.length ?? 0),
      hint: "Bounded newest-first page",
    },
  ];
}

/**
 * Zero-filled per-kind distribution for the entry's project. Delegates to the
 * canonical `timelineKindStatRows` projection (order, labels, tones and share
 * bars) so this view cannot drift from `/timeline/stats`.
 */
export function timelineOverviewKindRows(
  overview?: TimelineOverview | null,
): TimelineKindStatRow[] {
  const stats: TimelineStats = {
    total_entries: timelineOverviewProjectEntries(overview),
    total_projects: 1,
    by_kind: overview?.counts?.by_kind ?? [],
    by_project: [],
    newest_entry_at: overview?.occurred_at ?? null,
    generated_at: overview?.generated_at ?? "",
  };
  return timelineKindStatRows(stats);
}

/** Newest-first same-project sibling entries projected into render-safe rows. */
export interface TimelineOverviewSibling {
  readonly key: string;
  readonly kindLabel: string;
  readonly kindTone: BadgeTone;
  readonly tone: BadgeTone;
  readonly label: string;
  readonly detail: string;
  readonly projectLabel: string;
  readonly occurredAt: string;
  readonly relativeTime: string;
  readonly isCurrent: boolean;
}

export function timelineOverviewRecentEntries(
  overview?: TimelineOverview | null,
  now: number = Date.now(),
): TimelineOverviewSibling[] {
  return (overview?.recent_entries ?? []).map((entry: TimelineEntry) => ({
    key: `${entry.kind}:${entry.id}`,
    kindLabel: timelineOverviewKindLabel(entry.kind),
    kindTone: timelineOverviewKindTone(entry.kind),
    tone: timelineOverviewTone(entry.tone),
    label: entry.label,
    detail: entry.detail || NO_DETAIL,
    projectLabel: overview?.project_name || "",
    occurredAt: entry.occurred_at,
    relativeTime: timelineOverviewRelativeLabel(entry.occurred_at, now),
    isCurrent: `${entry.kind}:${entry.id}` === overview?.entry_key,
  }));
}

/** False only when the snapshot is missing or entirely zero-filled/empty. */
export function hasTimelineOverviewData(overview?: TimelineOverview | null): boolean {
  if (!overview) return false;
  return (
    timelineOverviewProjectEntries(overview) > 0 ||
    timelineOverviewWorkspaceEntries(overview) > 0 ||
    (overview.recent_entries?.length ?? 0) > 0
  );
}

/** One-line summary for the panel footer. */
export function timelineOverviewSummaryLabel(overview?: TimelineOverview | null): string {
  if (!overview) return "";
  return `${timelineOverviewProjectEntries(overview)} entries · ${timelineOverviewProjectKinds(overview)} kinds`;
}

/** Scope-aware empty-state copy for the entry picker. */
export function timelineOverviewEmptyDescription(projectScoped: boolean): string {
  return projectScoped
    ? "Timeline entries in this project will appear here as work happens."
    : "Project, asset, job, conversation, message, comment and upload entries will appear here as the studio works.";
}

/**
 * Picker options derived from the authoritative timeline feed. Each option's
 * value is the stable `<kind>:<uuid>` composite key the overview endpoint resolves.
 */
export interface TimelineOverviewPickerOption {
  readonly value: string;
  readonly label: string;
  readonly entryKey: string;
}

export function timelineOverviewPickerOptions(
  feed: Timeline | undefined,
  now: number = Date.now(),
): TimelineOverviewPickerOption[] {
  return (feed?.items ?? []).map((entry: TimelineEntry) => {
    const entryKey = `${entry.kind}:${entry.id}`;
    return {
      value: entryKey,
      label: `${timelineOverviewKindLabel(entry.kind)} · ${entry.label} · ${timelineOverviewRelativeLabel(entry.occurred_at, now)}`,
      entryKey,
    };
  });
}

/** Resolve the active picker option, falling back to the first available row. */
export function timelineOverviewActiveOption(
  options: readonly TimelineOverviewPickerOption[],
  selectedValue: string,
): TimelineOverviewPickerOption | undefined {
  return options.find((option) => option.value === selectedValue) ?? options[0];
}
