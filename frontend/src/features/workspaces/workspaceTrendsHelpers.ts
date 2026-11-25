/**
 * Display models for the authoritative workspace activity-trend directory (C715
 * mocks follow-up of `GET /workspace/trends`). Every value rendered by
 * `WorkspaceTrendsPanel` is derived here from the raw `WorkspaceTrends` payload so
 * loading/error/missing/empty/populated states stay consistent across mock and
 * live transports and the JSX stays free of inline derivation.
 *
 * The directory is zero-filled over the canonical 23-domain vocabulary: each
 * domain compares its recent active-day record count against the preceding
 * window (both read from its own `/{domain}/calendar` derivation, never a second
 * index) and carries a coarse trend direction + 1-decimal change percent.
 * `total_recent`, `total_prior` and `trending_up` describe the whole filtered
 * scope and are never bounded. A `domain` filter narrows to one domain, a
 * `project_id` scope drops the five global domains, and a `window` (1..90) sets
 * the compared calendar span. Canonical labels and scope chips are reused from
 * `workspaceDomainsHelpers` so the trend directory cannot drift from the record /
 * peak directories. Helpers tolerate `undefined` and return render-safe values.
 */

import type { WorkspaceDomain } from "../../lib/workspaceDomains";
import { WORKSPACE_DOMAINS } from "../../lib/workspaceDomains";
import type {
  WorkspaceTrend,
  WorkspaceTrends,
  WorkspaceTrendsOptions,
} from "../../lib/workspaceTrends";
import {
  DEFAULT_WORKSPACE_TREND_WINDOW,
  MAX_WORKSPACE_TREND_WINDOW,
  WORKSPACE_TREND_DOMAINS,
} from "../../lib/workspaceTrends";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import {
  WORKSPACE_DOMAIN_FILTERS,
  WORKSPACE_DOMAIN_LABELS,
  workspaceDomainsCountLabel,
  workspaceDomainsDomainChipLabel,
  workspaceDomainsScopeChips,
  type WorkspaceDomainsScopeChip,
} from "./workspaceDomainsHelpers";

/** Reusable canonical vocabulary: one chip label per domain, all-domains first. */
export const WORKSPACE_TREND_FILTERS = WORKSPACE_DOMAIN_FILTERS;
export const WORKSPACE_TREND_LABELS = WORKSPACE_DOMAIN_LABELS;
export const workspaceTrendsDomainChipLabel = workspaceDomainsDomainChipLabel;
export const workspaceTrendsScopeChips = workspaceDomainsScopeChips;
export type WorkspaceTrendsScopeChip = WorkspaceDomainsScopeChip;

/** Bounded, meaningful comparison windows offered by the panel's chip group. */
export const WORKSPACE_TREND_WINDOWS: readonly number[] = [7, 14, 30, 60, 90];

/** Count labels share the canonical thousands-separated formatter. */
export const workspaceTrendsCountLabel = workspaceDomainsCountLabel;

/** Clamp a UI window value to the authoritative 1..90 range (integer, safe). */
export function normalizeWorkspaceTrendWindow(value: number | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return DEFAULT_WORKSPACE_TREND_WINDOW;
  return Math.min(MAX_WORKSPACE_TREND_WINDOW, Math.max(1, Math.trunc(value)));
}

/**
 * Hook query options from the active domain filter, project scope and window.
 * Blank project scopes are omitted so the endpoint sees the unscoped directory;
 * the window is always passed (bounded) so the dropdown can never emit a 422.
 */
export function buildWorkspaceTrendsOptions(
  domain: WorkspaceDomain | undefined,
  projectId: string | undefined,
  window: number,
): WorkspaceTrendsOptions {
  const trimmed = projectId?.trim();
  return {
    ...(domain ? { domain } : {}),
    ...(trimmed ? { projectId: trimmed } : {}),
    window: normalizeWorkspaceTrendWindow(window),
  };
}

/** Compact chip label for a comparison window (e.g. `30d`). */
export function workspaceTrendsWindowChipLabel(value: number): string {
  return `${normalizeWorkspaceTrendWindow(value)}d`;
}

interface TrendDisplay {
  readonly label: string;
  readonly tone: BadgeTone;
  readonly arrow: string;
}

/** Canonical badge label/tone/arrow for each authoritative trend direction. */
const TREND_DISPLAY: Readonly<Record<WorkspaceTrend, TrendDisplay>> = {
  inactive: { label: "Inactive", tone: "neutral", arrow: "—" },
  new: { label: "New", tone: "info", arrow: "↑" },
  up: { label: "Up", tone: "success", arrow: "↑" },
  down: { label: "Down", tone: "danger", arrow: "↓" },
  flat: { label: "Flat", tone: "neutral", arrow: "→" },
};

function asTrend(value: unknown): WorkspaceTrend | undefined {
  return typeof value === "string" && value in TREND_DISPLAY ? (value as WorkspaceTrend) : undefined;
}

/** Badge label for a trend direction, render-safe for unknown values. */
export function workspaceTrendLabel(trend: WorkspaceTrend | undefined): string {
  return (trend && TREND_DISPLAY[trend]?.label) || "Unknown";
}

/** Badge tone for a trend direction, render-safe for unknown values. */
export function workspaceTrendTone(trend: WorkspaceTrend | undefined): BadgeTone {
  return (trend && TREND_DISPLAY[trend]?.tone) || "neutral";
}

/** Directional arrow for a trend direction, render-safe for unknown values. */
export function workspaceTrendArrow(trend: WorkspaceTrend | undefined): string {
  return (trend && TREND_DISPLAY[trend]?.arrow) || "—";
}

/** Signed 1-decimal percentage label (e.g. `+12.5%`, `0%`, `-3.2%`). */
export function workspaceTrendsChangeLabel(value: number | undefined): string {
  const number = typeof value === "number" && Number.isFinite(value) ? value : 0;
  const rounded = Math.round(number * 10) / 10;
  const sign = rounded > 0 ? "+" : "";
  // Avoid rendering "-0%" for tiny negative values that round to zero.
  return `${sign}${rounded === 0 ? 0 : rounded}%`;
}

function count(value: number | undefined): number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : 0;
}

function percent(value: number | undefined): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

/** One zero-filled row of the canonical per-domain trend directory. */
export interface WorkspaceTrendsRow {
  readonly domain: WorkspaceDomain;
  readonly label: string;
  readonly recentCount: number;
  readonly recentCountLabel: string;
  readonly priorCount: number;
  readonly priorCountLabel: string;
  readonly trend: WorkspaceTrend | undefined;
  readonly trendLabel: string;
  readonly trendTone: BadgeTone;
  readonly trendArrow: string;
  readonly changePercent: number;
  readonly changePercentLabel: string;
  /** Fraction of the summed recent counts, 0 for an empty directory. */
  readonly recentShare: number;
  /** Pre-rounded CSS width for the recent-share bar (rendered verbatim by JSX). */
  readonly barWidth: string;
  readonly active: boolean;
}

interface TrendCounts {
  readonly recent: number;
  readonly prior: number;
  readonly trend: WorkspaceTrend | undefined;
  readonly change: number;
}

/**
 * Map the directory into 23 render-ready rows in canonical order. Domains absent
 * from `trends` are zero-filled (the endpoint always sends them, but a partial or
 * older payload must still render); malformed entries and duplicates cannot
 * inflate a bucket. The badge tone reflects the canonical trend direction so an
 * increase, decrease and new domain are distinguishable at a glance.
 */
export function workspaceTrendsRows(directory?: WorkspaceTrends): readonly WorkspaceTrendsRow[] {
  const byDomain = new Map<WorkspaceDomain, TrendCounts>();
  for (const entry of directory?.trends ?? []) {
    if (!entry || !WORKSPACE_DOMAINS.includes(entry.domain)) continue;
    // First occurrence wins so a malformed duplicate cannot inflate a bucket.
    if (byDomain.has(entry.domain)) continue;
    byDomain.set(entry.domain, {
      recent: count(entry.recent_count),
      prior: count(entry.prior_count),
      trend: asTrend(entry.trend),
      change: percent(entry.change_percent),
    });
  }
  const rows: WorkspaceTrendsRow[] = WORKSPACE_TREND_DOMAINS.map((domain) => {
    const values = byDomain.get(domain) ?? { recent: 0, prior: 0, trend: undefined, change: 0 };
    return {
      domain,
      label: WORKSPACE_DOMAIN_LABELS[domain],
      recentCount: values.recent,
      recentCountLabel: workspaceTrendsCountLabel(values.recent),
      priorCount: values.prior,
      priorCountLabel: workspaceTrendsCountLabel(values.prior),
      trend: values.trend,
      trendLabel: workspaceTrendLabel(values.trend),
      trendTone: workspaceTrendTone(values.trend),
      trendArrow: workspaceTrendArrow(values.trend),
      changePercent: values.change,
      changePercentLabel: workspaceTrendsChangeLabel(values.change),
      recentShare: 0,
      barWidth: "0%",
      active: values.recent > 0 || values.prior > 0,
    };
  });
  const sum = rows.reduce((total, row) => total + row.recentCount, 0);
  return rows.map((row) => {
    const share = sum > 0 ? row.recentCount / sum : 0;
    return { ...row, recentShare: share, barWidth: `${Math.round(share * 100)}%` };
  });
}

/** Domains trending up, biggest percentage gain first (id tie-break). */
export function workspaceTrendsTrendingDomains(
  directory?: WorkspaceTrends,
): readonly WorkspaceTrendsRow[] {
  return workspaceTrendsRows(directory)
    .filter((row) => row.trend === "up")
    .slice()
    .sort(
      (a, b) =>
        b.changePercent - a.changePercent ||
        b.recentCount - a.recentCount ||
        a.domain.localeCompare(b.domain),
    );
}

/** One headline card above the breakdown. */
export interface WorkspaceTrendsCard {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

/** Four summary cards derived from the authoritative totals and zero-filled rows. */
export function workspaceTrendsCards(directory?: WorkspaceTrends): readonly WorkspaceTrendsCard[] {
  const totalRecent = count(directory?.total_recent);
  const totalPrior = count(directory?.total_prior);
  const netChange = totalPrior > 0 ? Math.round(((totalRecent - totalPrior) * 1000) / totalPrior) / 10 : 0;
  return [
    {
      key: "recent",
      label: "Recent records",
      value: workspaceTrendsCountLabel(totalRecent),
      hint: "Whole scope in the recent window",
    },
    {
      key: "prior",
      label: "Prior records",
      value: workspaceTrendsCountLabel(totalPrior),
      hint: "Whole scope in the preceding window",
    },
    {
      key: "up",
      label: "Trending up",
      value: workspaceTrendsCountLabel(directory?.trending_up),
      hint: "Domains with more records than the prior window",
    },
    {
      key: "net",
      label: "Net change",
      value: workspaceTrendsChangeLabel(netChange),
      hint: "Recent vs prior across the selected domains",
    },
  ];
}

/** Header description from the visible scope and the authoritative totals. */
export function workspaceTrendsSummary(
  directory: WorkspaceTrends | undefined,
  domain: WorkspaceDomain | undefined,
  projectScoped: boolean,
  window: number,
): string {
  const scope = [
    workspaceTrendsDomainChipLabel(domain),
    ...(projectScoped ? ["one project"] : ["all projects"]),
  ].join(" · ");
  const days = normalizeWorkspaceTrendWindow(window);
  return `${workspaceTrendsCountLabel(directory?.total_recent)} recent records · ${scope} · last ${days}d`;
}

/** True when the snapshot carries any trend signal (totals win). */
export function hasWorkspaceTrendsData(directory?: WorkspaceTrends): boolean {
  return (
    count(directory?.total_recent) > 0 ||
    count(directory?.total_prior) > 0 ||
    workspaceTrendsRows(directory).some((row) => row.active)
  );
}

/** Scope-aware empty-state copy for the trend directory. */
export function workspaceTrendsEmptyDescription(
  domain: WorkspaceDomain | undefined,
  projectScoped: boolean,
): string {
  const scope = projectScoped ? "in this project" : "across the workspace";
  return domain
    ? `The ${WORKSPACE_DOMAIN_LABELS[domain].toLowerCase()} domain has no recent or prior activity ${scope} yet. Trends appear as assets, jobs and conversations are created.`
    : `No domain has recent or prior activity ${scope} yet. Trends appear as assets, jobs and conversations are created.`;
}

/** Compact relative "generated at" label for the directory footer. */
export function workspaceTrendsGeneratedAtLabel(
  directory?: WorkspaceTrends,
  now: number = Date.now(),
): string {
  if (!directory?.generated_at) return "";
  return formatRelative(directory.generated_at, now);
}
