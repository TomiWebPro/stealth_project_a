/**
 * Display models for the authoritative workspace activity-streak directory (C719
 * mocks follow-up of `GET /workspace/streaks`). Every value rendered by
 * `WorkspaceStreaksPanel` is derived here from the raw `WorkspaceStreaks` payload
 * so loading/error/missing/empty/populated states stay consistent across mock and
 * live transports and the JSX stays free of inline derivation.
 *
 * The directory is zero-filled over the canonical 23-domain vocabulary: each
 * domain carries a current active-day streak (ending on the repository clock's
 * UTC date), a longest streak inside the trailing `window`, a distinct active-day
 * count and a coarse tone. `active_domains` and `longest_streak` describe the whole
 * filtered scope and are never bounded. A `domain` filter narrows to one domain, a
 * `project_id` scope drops the five global domains (emitted as zero rows) and a
 * `window` (1..365) sets the measured trailing span. Canonical labels and scope
 * chips are reused from `workspaceDomainsHelpers` so the streak directory cannot
 * drift from the record / peak / trend directories. Helpers tolerate `undefined`
 * and return render-safe values.
 */

import type { WorkspaceDomain } from "../../lib/workspaceDomains";
import type {
  WorkspaceStreakTone,
  WorkspaceStreaks,
  WorkspaceStreaksOptions,
} from "../../lib/workspaceStreaks";
import {
  DEFAULT_WORKSPACE_STREAK_WINDOW,
  MAX_WORKSPACE_STREAK_WINDOW,
  WORKSPACE_STREAK_DOMAINS,
} from "../../lib/workspaceStreaks";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import {
  WORKSPACE_DOMAIN_FILTERS,
  WORKSPACE_DOMAIN_LABELS,
  workspaceDomainsCountLabel,
  workspaceDomainsDaysLabel,
  workspaceDomainsDomainChipLabel,
  workspaceDomainsScopeChips,
  type WorkspaceDomainsScopeChip,
} from "./workspaceDomainsHelpers";

/** Reusable canonical vocabulary: one chip label per domain, all-domains first. */
export const WORKSPACE_STREAK_FILTERS = WORKSPACE_DOMAIN_FILTERS;
export const WORKSPACE_STREAK_LABELS = WORKSPACE_DOMAIN_LABELS;
export const workspaceStreaksDomainChipLabel = workspaceDomainsDomainChipLabel;
export const workspaceStreaksScopeChips = workspaceDomainsScopeChips;
export type WorkspaceStreaksScopeChip = WorkspaceDomainsScopeChip;

/** Bounded, meaningful windows offered by the panel's chip group (default 90d). */
export const WORKSPACE_STREAK_WINDOWS: readonly number[] = [30, 60, 90, 180, 365];

/** Count / day labels share the canonical formatters used by the other directories. */
export const workspaceStreaksCountLabel = workspaceDomainsCountLabel;
export const workspaceStreakDaysLabel = workspaceDomainsDaysLabel;

/** Clamp a UI window value to the authoritative 1..365 range (integer, safe). */
export function normalizeWorkspaceStreakWindow(value: number | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return DEFAULT_WORKSPACE_STREAK_WINDOW;
  return Math.min(MAX_WORKSPACE_STREAK_WINDOW, Math.max(1, Math.trunc(value)));
}

/**
 * Hook query options from the active domain filter, project scope and window.
 * Blank project scopes are omitted so the endpoint sees the unscoped directory;
 * the window is always passed (bounded) so the dropdown can never emit a 422.
 */
export function buildWorkspaceStreaksOptions(
  domain: WorkspaceDomain | undefined,
  projectId: string | undefined,
  window: number,
): WorkspaceStreaksOptions {
  const trimmed = projectId?.trim();
  return {
    ...(domain ? { domain } : {}),
    ...(trimmed ? { projectId: trimmed } : {}),
    window: normalizeWorkspaceStreakWindow(window),
  };
}

/** Compact chip label for a streak window (e.g. `90d`). */
export function workspaceStreaksWindowChipLabel(value: number): string {
  return `${normalizeWorkspaceStreakWindow(value)}d`;
}

interface StreakDisplay {
  readonly label: string;
  readonly badgeTone: BadgeTone;
  readonly glyph: string;
}

/** Canonical badge label/tone/glyph for each authoritative streak tone. */
const STREAK_DISPLAY: Readonly<Record<WorkspaceStreakTone, StreakDisplay>> = {
  inactive: { label: "Inactive", badgeTone: "neutral", glyph: "○" },
  emerging: { label: "Emerging", badgeTone: "info", glyph: "◔" },
  consistent: { label: "Consistent", badgeTone: "accent", glyph: "◑" },
  strong: { label: "Strong", badgeTone: "success", glyph: "●" },
};

/** Canonical tone order used by the legend (mirrors the backend classifier). */
export const WORKSPACE_STREAK_TONES: readonly WorkspaceStreakTone[] = [
  "inactive",
  "emerging",
  "consistent",
  "strong",
];

function asTone(value: unknown): WorkspaceStreakTone | undefined {
  return typeof value === "string" && value in STREAK_DISPLAY ? (value as WorkspaceStreakTone) : undefined;
}

/** Badge label for a streak tone, render-safe for unknown values. */
export function workspaceStreakToneLabel(tone: WorkspaceStreakTone | undefined): string {
  return (tone && STREAK_DISPLAY[tone]?.label) || "Unknown";
}

/** Badge tone for a streak tone, render-safe for unknown values. */
export function workspaceStreakBadgeTone(tone: WorkspaceStreakTone | undefined): BadgeTone {
  return (tone && STREAK_DISPLAY[tone]?.badgeTone) || "neutral";
}

/** Compact glyph for a streak tone, render-safe for unknown values. */
export function workspaceStreakGlyph(tone: WorkspaceStreakTone | undefined): string {
  return (tone && STREAK_DISPLAY[tone]?.glyph) || "○";
}

function count(value: number | undefined): number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : 0;
}

/** One zero-filled row of the canonical per-domain streak directory. */
export interface WorkspaceStreaksRow {
  readonly domain: WorkspaceDomain;
  readonly label: string;
  readonly currentStreak: number;
  readonly currentStreakLabel: string;
  readonly longestStreak: number;
  readonly longestStreakLabel: string;
  readonly activeDays: number;
  readonly activeDaysLabel: string;
  readonly tone: WorkspaceStreakTone | undefined;
  readonly toneLabel: string;
  readonly toneBadgeTone: BadgeTone;
  readonly toneGlyph: string;
  /** Fraction of the directory's longest streak, 0 for an empty directory. */
  readonly streakShare: number;
  /** Pre-rounded CSS width for the streak-share bar (rendered verbatim by JSX). */
  readonly barWidth: string;
  readonly active: boolean;
}

interface StreakCounts {
  readonly current: number;
  readonly longest: number;
  readonly days: number;
  readonly tone: WorkspaceStreakTone | undefined;
}

/**
 * Map the directory into 23 render-ready rows in canonical order. Domains absent
 * from `streaks` are zero-filled (the endpoint always sends them, but a partial or
 * older payload must still render); malformed entries and duplicates cannot
 * inflate a bucket. The badge tone reflects the canonical current-streak tone.
 */
export function workspaceStreaksRows(directory?: WorkspaceStreaks): readonly WorkspaceStreaksRow[] {
  const byDomain = new Map<WorkspaceDomain, StreakCounts>();
  for (const entry of directory?.streaks ?? []) {
    if (!entry || !WORKSPACE_STREAK_DOMAINS.includes(entry.domain)) continue;
    // First occurrence wins so a malformed duplicate cannot inflate a bucket.
    if (byDomain.has(entry.domain)) continue;
    byDomain.set(entry.domain, {
      current: count(entry.current_streak),
      longest: count(entry.longest_streak),
      days: count(entry.active_days),
      tone: asTone(entry.tone),
    });
  }
  const rows: WorkspaceStreaksRow[] = WORKSPACE_STREAK_DOMAINS.map((domain) => {
    const values = byDomain.get(domain) ?? {
      current: 0,
      longest: 0,
      days: 0,
      tone: "inactive" as WorkspaceStreakTone,
    };
    return {
      domain,
      label: WORKSPACE_DOMAIN_LABELS[domain],
      currentStreak: values.current,
      currentStreakLabel: workspaceStreakDaysLabel(values.current),
      longestStreak: values.longest,
      longestStreakLabel: workspaceStreakDaysLabel(values.longest),
      activeDays: values.days,
      activeDaysLabel: workspaceStreakDaysLabel(values.days),
      tone: values.tone,
      toneLabel: workspaceStreakToneLabel(values.tone),
      toneBadgeTone: workspaceStreakBadgeTone(values.tone),
      toneGlyph: workspaceStreakGlyph(values.tone),
      streakShare: 0,
      barWidth: "0%",
      active: values.current > 0 || values.longest > 0 || values.days > 0,
    };
  });
  const peak = Math.max(0, ...rows.map((row) => row.longestStreak));
  return rows.map((row) => {
    const share = peak > 0 ? row.longestStreak / peak : 0;
    return { ...row, streakShare: share, barWidth: `${Math.round(share * 100)}%` };
  });
}

/** Domains with a live current streak, longest current first (id tie-break). */
export function workspaceStreakLeaders(
  directory?: WorkspaceStreaks,
): readonly WorkspaceStreaksRow[] {
  return workspaceStreaksRows(directory)
    .filter((row) => row.currentStreak > 0)
    .slice()
    .sort(
      (a, b) =>
        b.currentStreak - a.currentStreak ||
        b.longestStreak - a.longestStreak ||
        a.domain.localeCompare(b.domain),
    );
}

/** One tone-bucket count for the directory legend. */
export interface WorkspaceStreakToneCount {
  readonly tone: WorkspaceStreakTone;
  readonly label: string;
  readonly badgeTone: BadgeTone;
  readonly glyph: string;
  readonly count: number;
}

/** Zero-filled legend counts in canonical tone order (one bucket per domain). */
export function workspaceStreakToneCounts(
  directory?: WorkspaceStreaks,
): readonly WorkspaceStreakToneCount[] {
  const rows = workspaceStreaksRows(directory);
  return WORKSPACE_STREAK_TONES.map((tone) => ({
    tone,
    label: workspaceStreakToneLabel(tone),
    badgeTone: workspaceStreakBadgeTone(tone),
    glyph: workspaceStreakGlyph(tone),
    count: rows.filter((row) => row.tone === tone).length,
  }));
}

/** One headline card above the breakdown. */
export interface WorkspaceStreaksCard {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

/** Four summary cards derived from the authoritative totals and zero-filled rows. */
export function workspaceStreaksCards(directory?: WorkspaceStreaks): readonly WorkspaceStreaksCard[] {
  const rows = workspaceStreaksRows(directory);
  const totalDays = rows.reduce((sum, row) => sum + row.activeDays, 0);
  return [
    {
      key: "active",
      label: "Active domains",
      value: workspaceStreaksCountLabel(directory?.active_domains),
      hint: "Domains with activity in the window",
    },
    {
      key: "longest",
      label: "Longest streak",
      value: workspaceStreakDaysLabel(directory?.longest_streak),
      hint: "Best consecutive-day run in scope",
    },
    {
      key: "strong",
      label: "Strong streaks",
      value: workspaceStreaksCountLabel(rows.filter((row) => row.tone === "strong").length),
      hint: "Domains at 7+ consecutive days",
    },
    {
      key: "days",
      label: "Active days",
      value: workspaceStreaksCountLabel(totalDays),
      hint: "Distinct active days across domains",
    },
  ];
}

/** Header description from the visible scope and the authoritative totals. */
export function workspaceStreaksSummary(
  directory: WorkspaceStreaks | undefined,
  domain: WorkspaceDomain | undefined,
  projectScoped: boolean,
  window: number,
): string {
  const scope = [
    workspaceStreaksDomainChipLabel(domain),
    ...(projectScoped ? ["one project"] : ["all projects"]),
  ].join(" · ");
  const days = normalizeWorkspaceStreakWindow(window);
  return `${workspaceStreaksCountLabel(directory?.active_domains)} active domains · ${scope} · last ${days}d`;
}

/** True when the snapshot carries any streak signal (totals win). */
export function hasWorkspaceStreaksData(directory?: WorkspaceStreaks): boolean {
  return (
    count(directory?.active_domains) > 0 ||
    count(directory?.longest_streak) > 0 ||
    workspaceStreaksRows(directory).some((row) => row.active)
  );
}

/** Scope-aware empty-state copy for the streak directory. */
export function workspaceStreaksEmptyDescription(
  domain: WorkspaceDomain | undefined,
  projectScoped: boolean,
): string {
  const scope = projectScoped ? "in this project" : "across the workspace";
  return domain
    ? `The ${WORKSPACE_DOMAIN_LABELS[domain].toLowerCase()} domain has no active-day streak ${scope} yet. Streaks appear as assets, jobs and conversations are created.`
    : `No domain has an active-day streak ${scope} yet. Streaks appear as assets, jobs and conversations are created.`;
}

/** Compact relative "generated at" label for the directory footer. */
export function workspaceStreaksGeneratedAtLabel(
  directory?: WorkspaceStreaks,
  now: number = Date.now(),
): string {
  if (!directory?.generated_at) return "";
  return formatRelative(directory.generated_at, now);
}
