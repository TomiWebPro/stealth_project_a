/**
 * Display models for the authoritative workspace statistics rollup (C698
 * backend / C700 mocks / C701 CI follow-up of `GET /workspace/stats`). Every
 * value rendered by `WorkspaceStatsPanel` is derived here from the raw
 * `WorkspaceStats` payload so loading/error/missing/empty/populated states stay
 * consistent across mock and live transports and the JSX stays free of inline
 * derivation.
 *
 * The rollup is zero-filled over the canonical 23-domain vocabulary in the
 * order shared with the workspace calendar; a `domain` filter narrows the
 * headline to one domain and a `project_id` scope is forwarded to the 18
 * project-aware derivations only. Helpers tolerate `undefined` (query not
 * settled / failed) and return zero-filled, render-safe values.
 */

import type { Project, WorkspaceStats, WorkspaceStatsDomain } from "../../lib/types";
import {
  WORKSPACE_STATS_DOMAINS,
  type WorkspaceStatsOptions,
} from "../../lib/workspaceStats";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";

/** Friendly label for every canonical stats domain (exhaustive by construction). */
export const WORKSPACE_STATS_DOMAIN_LABELS: Readonly<Record<WorkspaceStatsDomain, string>> = {
  activity: "Activity",
  asset: "Assets",
  collaboration: "Collaboration",
  comment: "Comments",
  conversation: "Conversations",
  event: "Events",
  extension: "Extensions",
  job: "Jobs",
  lineage: "Lineage",
  membership: "Membership",
  message: "Messages",
  orchestration: "Orchestration",
  organization: "Organizations",
  pipeline: "Pipelines",
  project: "Projects",
  publish: "Publishes",
  retry: "Retries",
  search: "Search",
  tag: "Tags",
  timeline: "Timeline",
  upload: "Uploads",
  user: "Users",
  version: "Versions",
};

/** "All domains" chip label plus one chip per canonical domain. */
export const WORKSPACE_STATS_DOMAIN_FILTERS: readonly (WorkspaceStatsDomain | undefined)[] = [
  undefined,
  ...WORKSPACE_STATS_DOMAINS,
];

/**
 * Hook query options from the active domain filter and project scope. Blank
 * project scopes are omitted so the endpoint sees the unscoped rollup; a
 * present domain is forwarded verbatim (the helper only offers valid values).
 */
export function buildWorkspaceStatsOptions(
  domain: WorkspaceStatsDomain | undefined,
  projectId: string | undefined,
): WorkspaceStatsOptions {
  const trimmed = projectId?.trim();
  return {
    ...(domain ? { domain } : {}),
    ...(trimmed ? { projectId: trimmed } : {}),
  };
}

function count(value: number | undefined): number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : 0;
}

/** Stable thousands-separated rendering of a headline count. */
export function workspaceStatsCountLabel(value: number | undefined): string {
  return count(value).toLocaleString("en-US");
}

/** Friendly label for a domain chip; `undefined` is the unfiltered "All" chip. */
export function workspaceStatsDomainChipLabel(domain: WorkspaceStatsDomain | undefined): string {
  return domain ? WORKSPACE_STATS_DOMAIN_LABELS[domain] : "All domains";
}

/** One zero-filled row of the canonical per-domain headline breakdown. */
export interface WorkspaceStatsDomainRow {
  readonly domain: WorkspaceStatsDomain;
  readonly label: string;
  readonly count: number;
  readonly countLabel: string;
  /** Fraction of the summed headlines, 0 for an empty rollup. */
  readonly share: number;
  readonly tone: BadgeTone;
  readonly active: boolean;
}

/**
 * Map the rollup into 23 render-ready rows in canonical order. Domains absent
 * from `by_domain` are zero-filled (the endpoint always sends them, but a
 * partial/older payload must still render); malformed entries and duplicates
 * cannot inflate a bucket. Tones are derived from the descending rank so the
 * two largest active domains are highlighted consistently.
 */
export function workspaceStatsDomainRows(
  stats?: WorkspaceStats,
): readonly WorkspaceStatsDomainRow[] {
  const counts = new Map<WorkspaceStatsDomain, number>();
  for (const entry of stats?.by_domain ?? []) {
    if (!entry || !WORKSPACE_STATS_DOMAINS.includes(entry.domain)) continue;
    // First occurrence wins so a malformed duplicate cannot inflate a bucket.
    if (!counts.has(entry.domain)) counts.set(entry.domain, count(entry.count));
  }
  const rows = WORKSPACE_STATS_DOMAINS.map((domain) => {
    const value = counts.get(domain) ?? 0;
    return {
      domain,
      label: WORKSPACE_STATS_DOMAIN_LABELS[domain],
      count: value,
      countLabel: workspaceStatsCountLabel(value),
      share: 0,
      tone: "neutral" as BadgeTone,
      active: value > 0,
    };
  });
  const sum = rows.reduce((total, row) => total + row.count, 0);
  const ranked = rows
    .filter((row) => row.active)
    .slice()
    .sort((a, b) => b.count - a.count || a.domain.localeCompare(b.domain));
  const accentDomains = new Set(ranked.slice(0, 1).map((row) => row.domain));
  const infoDomains = new Set(ranked.slice(1, 2).map((row) => row.domain));
  return rows.map((row) => {
    const tone: BadgeTone = !row.active
      ? "neutral"
      : accentDomains.has(row.domain)
        ? "accent"
        : infoDomains.has(row.domain)
          ? "info"
          : "neutral";
    return {
      ...row,
      share: sum > 0 ? row.count / sum : 0,
      tone,
    };
  });
}

/** Active domains only, largest headline first (ties broken by domain id). */
export function workspaceStatsTopDomains(
  stats?: WorkspaceStats,
): readonly WorkspaceStatsDomainRow[] {
  return workspaceStatsDomainRows(stats)
    .filter((row) => row.active)
    .slice()
    .sort((a, b) => b.count - a.count || a.domain.localeCompare(b.domain));
}

/** One headline card above the breakdown. */
export interface WorkspaceStatsCard {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

/** Four summary cards derived from the authoritative total and zero-filled rows. */
export function workspaceStatsCards(stats?: WorkspaceStats): readonly WorkspaceStatsCard[] {
  const rows = workspaceStatsDomainRows(stats);
  const active = rows.filter((row) => row.active);
  const top = workspaceStatsTopDomains(stats)[0];
  const coverage = Math.round((active.length / WORKSPACE_STATS_DOMAINS.length) * 100);
  return [
    {
      key: "total",
      label: "Headline counts",
      value: workspaceStatsCountLabel(stats?.total),
      hint: "Whole scope before any page/filter is applied",
    },
    {
      key: "active",
      label: "Active domains",
      value: `${active.length} / ${WORKSPACE_STATS_DOMAINS.length}`,
      hint: "Domains reporting at least one record",
    },
    {
      key: "top",
      label: "Top domain",
      value: top?.label ?? "—",
      hint: top ? `${top.countLabel} ${top.count === 1 ? "record" : "records"}` : "No domain data yet",
    },
    {
      key: "coverage",
      label: "Coverage",
      value: `${coverage}%`,
      hint: "Share of the canonical domain vocabulary in use",
    },
  ];
}

/** Header description from the visible scope and the authoritative total. */
export function workspaceStatsSummary(
  stats: WorkspaceStats | undefined,
  domain: WorkspaceStatsDomain | undefined,
  projectScoped: boolean,
): string {
  const scope = [
    workspaceStatsDomainChipLabel(domain),
    ...(projectScoped ? ["one project"] : ["all projects"]),
  ].join(" · ");
  return `${workspaceStatsCountLabel(stats?.total)} headlines · ${scope}`;
}

/** True when the snapshot carries any headline (the whole-scope total wins). */
export function hasWorkspaceStatsData(stats?: WorkspaceStats): boolean {
  return count(stats?.total) > 0 || workspaceStatsDomainRows(stats).some((row) => row.active);
}

/** Scope-aware empty-state copy for the rollup. */
export function workspaceStatsEmptyDescription(
  domain: WorkspaceStatsDomain | undefined,
  projectScoped: boolean,
): string {
  const scope = projectScoped ? "in this project" : "across the workspace";
  return domain
    ? `No ${WORKSPACE_STATS_DOMAIN_LABELS[domain].toLowerCase()} records ${scope} yet. Counts appear as assets, jobs and conversations are created.`
    : `No domain has indexed records ${scope} yet. Counts appear as assets, jobs and conversations are created.`;
}

/** Compact relative "generated at" label for the rollup footer. */
export function workspaceStatsGeneratedAtLabel(
  stats?: WorkspaceStats,
  now: number = Date.now(),
): string {
  if (!stats?.generated_at) return "";
  return formatRelative(stats.generated_at, now);
}

/** Whole-scope project chips; `projectId: undefined` is the unscoped "All" chip. */
export interface WorkspaceStatsScopeChip {
  readonly key: string;
  readonly label: string;
  readonly projectId: string | undefined;
}

/** Build project-scope chips from the authoritative project list, deduplicated by id. */
export function workspaceStatsScopeChips(
  projects: readonly Project[] | undefined,
): readonly WorkspaceStatsScopeChip[] {
  const chips: WorkspaceStatsScopeChip[] = [
    { key: "all", label: "All projects", projectId: undefined },
  ];
  const seen = new Set<string>();
  for (const project of projects ?? []) {
    if (!project || typeof project.id !== "string" || !project.id) continue;
    if (seen.has(project.id)) continue;
    seen.add(project.id);
    const name = typeof project.name === "string" ? project.name.trim() : "";
    chips.push({ key: project.id, label: name || project.id, projectId: project.id });
  }
  return chips;
}
