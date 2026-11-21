/**
 * Display models for the authoritative unified timeline statistics (C369/C372/
 * C373 follow-up). Every value rendered by `TimelineStatsPanel` is derived here
 * from the raw `TimelineStats` payload so empty, partial and populated states
 * stay consistent across mock and live transports and JSX stays free of inline
 * derivation.
 *
 * All helpers tolerate `undefined` (query not settled / error) and return
 * zero-filled, render-safe values. The kind order and labels are shared with
 * the timeline feed view (`timelineHelpers`) so the stats and stream cannot
 * drift. The backend keeps no second index: it derives this snapshot from the
 * very same cross-domain stream `/timeline` reads.
 */

import type {
  TimelineKind,
  TimelineKindCount,
  TimelineProjectCount,
  TimelineStats,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import { TIMELINE_KIND_LABELS } from "./timelineHelpers";

/** Stable display order — the canonical backend enum order, shared with the feed. */
export const TIMELINE_STAT_KIND_ORDER: readonly TimelineKind[] = [
  "project",
  "asset",
  "job",
  "conversation",
  "message",
  "comment",
  "upload",
];

/** Canonical kind → badge tone, shared with the timeline calendar view. */
export const TIMELINE_KIND_TONES: Readonly<Record<TimelineKind, BadgeTone>> = {
  project: "accent",
  asset: "info",
  job: "warning",
  conversation: "success",
  message: "neutral",
  comment: "accent",
  upload: "neutral",
};

const UNKNOWN_KIND = "Event";

export interface TimelineStatsCard {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

export interface TimelineKindStatRow {
  readonly kind: TimelineKind;
  readonly label: string;
  readonly count: number;
  /** Rounded share of all scoped entries, 0..100. */
  readonly percent: number;
  /** Fraction for a compact inline bar, 0..1. */
  readonly fraction: number;
  readonly tone: BadgeTone;
}

export interface TimelineProjectStatRow {
  readonly projectId: string;
  readonly label: string;
  readonly entries: number;
  /** Rounded share of all scoped entries, 0..100. */
  readonly percent: number;
  readonly fraction: number;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

/** Compact relative label for a timestamp, or an empty string when absent. */
export function timelineStatsRelativeLabel(
  value?: string | null,
  now: number = Date.now(),
): string {
  if (!value) return "";
  return formatRelative(value, now);
}

/** Short, stable label for a project id when no friendly name is known. */
export function shortTimelineProjectId(projectId: string): string {
  return projectId.length > 8 ? `${projectId.slice(0, 8)}…` : projectId;
}

/** Relative label for the newest entry in the snapshot. */
export function newestTimelineEntryLabel(
  stats?: TimelineStats,
  now: number = Date.now(),
): string {
  return timelineStatsRelativeLabel(stats?.newest_entry_at, now);
}

/** The authoritative counters plus active-project and newest-entry signals. */
export function timelineStatsCards(
  stats?: TimelineStats,
  now: number = Date.now(),
): TimelineStatsCard[] {
  const activeKinds = (stats?.by_kind ?? []).filter(
    (entry) => entry && Number.isFinite(entry.count) && entry.count > 0,
  ).length;
  return [
    {
      key: "entries",
      label: "Entries",
      value: String(stats?.total_entries ?? 0),
      hint: "Cross-domain signals",
    },
    {
      key: "projects",
      label: "Projects",
      value: String(stats?.total_projects ?? 0),
      hint: "Projects with activity",
    },
    {
      key: "latest",
      label: "Newest entry",
      value: newestTimelineEntryLabel(stats, now) || "—",
      hint: "Most recent signal",
    },
    {
      key: "kinds",
      label: "Active kinds",
      value: String(activeKinds),
      hint: "Of the seven domains",
    },
  ];
}

/** Zero-filled per-kind distribution with a share of all scoped entries. */
export function timelineKindStatRows(stats?: TimelineStats): TimelineKindStatRow[] {
  const counts = new Map<string, number>();
  for (const entry of stats?.by_kind ?? []) {
    if (entry && Number.isFinite(entry.count)) counts.set(entry.kind, entry.count);
  }
  const total = TIMELINE_STAT_KIND_ORDER.reduce((sum, kind) => sum + (counts.get(kind) ?? 0), 0);
  return TIMELINE_STAT_KIND_ORDER.map((kind) => {
    const count = counts.get(kind) ?? 0;
    const fraction = clamp01(total > 0 ? count / total : 0);
    return {
      kind,
      label: TIMELINE_KIND_LABELS[kind] ?? UNKNOWN_KIND,
      count,
      fraction,
      percent: Math.round(fraction * 100),
      tone: TIMELINE_KIND_TONES[kind] ?? "neutral",
    };
  });
}

/**
 * Per-project entry activity. Rows keep the backend's deterministic order
 * (descending entries, then project id); friendly names are resolved through
 * `projectNames` and fall back to a short id.
 */
export function timelineProjectStatRows(
  stats?: TimelineStats,
  projectNames: Readonly<Record<string, string>> = {},
): TimelineProjectStatRow[] {
  const rows = [...(stats?.by_project ?? [])].filter(
    (entry): entry is TimelineProjectCount =>
      Boolean(entry) && Number.isFinite(entry.entries),
  );
  const total = rows.reduce((sum, entry) => sum + entry.entries, 0);
  return rows
    .sort((a, b) => b.entries - a.entries || a.project_id.localeCompare(b.project_id))
    .map((entry) => {
      const fraction = clamp01(total > 0 ? entry.entries / total : 0);
      return {
        projectId: entry.project_id,
        label: projectNames[entry.project_id] || shortTimelineProjectId(entry.project_id),
        entries: entry.entries,
        fraction,
        percent: Math.round(fraction * 100),
      };
    });
}

/** True when the snapshot carries any entry or project. */
export function hasTimelineStatsData(stats?: TimelineStats): boolean {
  if (!stats) return false;
  return stats.total_entries > 0 || stats.total_projects > 0;
}

/** Compact relative "generated at" label for the snapshot footer. */
export function timelineStatsGeneratedAtLabel(
  stats?: TimelineStats,
  now: number = Date.now(),
): string {
  return timelineStatsRelativeLabel(stats?.generated_at, now);
}

/** Type guard narrowing a raw `by_kind` payload to a usable count. */
export function isTimelineKindCount(entry: unknown): entry is TimelineKindCount {
  return (
    Boolean(entry) &&
    typeof entry === "object" &&
    typeof (entry as TimelineKindCount).kind === "string" &&
    Number.isFinite((entry as TimelineKindCount).count)
  );
}
