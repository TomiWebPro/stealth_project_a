/**
 * Display models for the authoritative workspace domain directory (C703
 * backend / C705 mocks follow-up of `GET /workspace/domains`). Every value
 * rendered by `WorkspaceDomainsPanel` is derived here from the raw
 * `WorkspaceDomains` payload so loading/error/missing/empty/populated states
 * stay consistent across mock and live transports and the JSX stays free of
 * inline derivation.
 *
 * The directory is zero-filled over the canonical 23-domain vocabulary: each
 * domain carries a record count read from its own `/{domain}/stats` headline
 * and an active-day count from its `/{domain}/calendar` total. A `domain`
 * filter narrows to one domain and a `project_id` scope drops the five global
 * domains (they are emitted as zero rows). Helpers tolerate `undefined` (query
 * not settled / failed) and return zero-filled, render-safe values.
 */

import type {
  Project,
  WorkspaceDomain,
  WorkspaceDomainEntry,
  WorkspaceDomains,
} from "../../lib/types";
import {
  WORKSPACE_DOMAINS,
  type WorkspaceDomainsOptions,
} from "../../lib/workspaceDomains";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";

/** Friendly label for every canonical domain (exhaustive by construction). */
export const WORKSPACE_DOMAIN_LABELS: Readonly<Record<WorkspaceDomain, string>> = {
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

/** "All domains" chip plus one chip per canonical domain. */
export const WORKSPACE_DOMAIN_FILTERS: readonly (WorkspaceDomain | undefined)[] = [
  undefined,
  ...WORKSPACE_DOMAINS,
];

/**
 * Hook query options from the active domain filter and project scope. Blank
 * project scopes are omitted so the endpoint sees the unscoped directory; a
 * present domain is forwarded verbatim (the helper only offers valid values).
 */
export function buildWorkspaceDomainsOptions(
  domain: WorkspaceDomain | undefined,
  projectId: string | undefined,
): WorkspaceDomainsOptions {
  const trimmed = projectId?.trim();
  return {
    ...(domain ? { domain } : {}),
    ...(trimmed ? { projectId: trimmed } : {}),
  };
}

function count(value: number | undefined): number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : 0;
}

/** Stable thousands-separated rendering of a count. */
export function workspaceDomainsCountLabel(value: number | undefined): string {
  return count(value).toLocaleString("en-US");
}

/** "N days" label for an active-day count, singular-aware. */
export function workspaceDomainsDaysLabel(value: number | undefined): string {
  const days = count(value);
  return `${days.toLocaleString("en-US")} ${days === 1 ? "day" : "days"}`;
}

/** Friendly label for a domain chip; `undefined` is the unfiltered "All" chip. */
export function workspaceDomainsDomainChipLabel(domain: WorkspaceDomain | undefined): string {
  return domain ? WORKSPACE_DOMAIN_LABELS[domain] : "All domains";
}

/** One zero-filled row of the canonical per-domain size/activity directory. */
export interface WorkspaceDomainsRow {
  readonly domain: WorkspaceDomain;
  readonly label: string;
  readonly records: number;
  readonly recordsLabel: string;
  readonly activeDays: number;
  readonly activeDaysLabel: string;
  /** Fraction of the summed record counts, 0 for an empty directory. */
  readonly recordsShare: number;
  /** Pre-rounded CSS width for the record-share bar (rendered verbatim by JSX). */
  readonly barWidth: string;
  readonly tone: BadgeTone;
  readonly active: boolean;
}

/**
 * Map the directory into 23 render-ready rows in canonical order. Domains
 * absent from `domains` are zero-filled (the endpoint always sends them, but a
 * partial/older payload must still render); malformed entries and duplicates
 * cannot inflate a bucket. Tones are derived from the descending record rank
 * so the two largest active domains are highlighted consistently.
 */
export function workspaceDomainsRows(
  directory?: WorkspaceDomains,
): readonly WorkspaceDomainsRow[] {
  const records = new Map<WorkspaceDomain, number>();
  const days = new Map<WorkspaceDomain, number>();
  for (const entry of directory?.domains ?? []) {
    if (!entry || !WORKSPACE_DOMAINS.includes(entry.domain)) continue;
    // First occurrence wins so a malformed duplicate cannot inflate a bucket.
    if (records.has(entry.domain)) continue;
    records.set(entry.domain, count((entry as WorkspaceDomainEntry).records));
    days.set(entry.domain, count((entry as WorkspaceDomainEntry).active_days));
  }
  const rows: WorkspaceDomainsRow[] = WORKSPACE_DOMAINS.map((domain) => {
    const recordCount = records.get(domain) ?? 0;
    const dayCount = days.get(domain) ?? 0;
    return {
      domain,
      label: WORKSPACE_DOMAIN_LABELS[domain],
      records: recordCount,
      recordsLabel: workspaceDomainsCountLabel(recordCount),
      activeDays: dayCount,
      activeDaysLabel: workspaceDomainsDaysLabel(dayCount),
      recordsShare: 0,
      barWidth: "0%",
      tone: "neutral" as BadgeTone,
      active: recordCount > 0 || dayCount > 0,
    };
  });
  const sum = rows.reduce((total, row) => total + row.records, 0);
  const ranked = rows
    .filter((row) => row.active)
    .slice()
    .sort((a, b) => b.records - a.records || b.activeDays - a.activeDays || a.domain.localeCompare(b.domain));
  const accentDomains = new Set(ranked.slice(0, 1).map((row) => row.domain));
  const infoDomains = new Set(ranked.slice(1, 2).map((row) => row.domain));
  return rows.map((row) => {
    const share = sum > 0 ? row.records / sum : 0;
    const tone: BadgeTone = !row.active
      ? "neutral"
      : accentDomains.has(row.domain)
        ? "accent"
        : infoDomains.has(row.domain)
          ? "info"
          : "neutral";
    return {
      ...row,
      recordsShare: share,
      barWidth: `${Math.round(share * 100)}%`,
      tone,
    };
  });
}

/** Active domains only, largest record count first (ties broken by domain id). */
export function workspaceDomainsTopDomains(
  directory?: WorkspaceDomains,
): readonly WorkspaceDomainsRow[] {
  return workspaceDomainsRows(directory)
    .filter((row) => row.active)
    .slice()
    .sort((a, b) => b.records - a.records || b.activeDays - a.activeDays || a.domain.localeCompare(b.domain));
}

/** One headline card above the breakdown. */
export interface WorkspaceDomainsCard {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

/** Four summary cards derived from the authoritative totals and zero-filled rows. */
export function workspaceDomainsCards(
  directory?: WorkspaceDomains,
): readonly WorkspaceDomainsCard[] {
  const rows = workspaceDomainsRows(directory);
  const active = rows.filter((row) => row.active);
  const top = workspaceDomainsTopDomains(directory)[0];
  return [
    {
      key: "records",
      label: "Indexed records",
      value: workspaceDomainsCountLabel(directory?.total_records),
      hint: "Whole scope before any domain/project filter is applied",
    },
    {
      key: "active",
      label: "Active domains",
      value: `${active.length} / ${WORKSPACE_DOMAINS.length}`,
      hint: "Domains reporting records or active days",
    },
    {
      key: "top",
      label: "Largest domain",
      value: top?.label ?? "—",
      hint: top ? `${top.recordsLabel} records · ${top.activeDaysLabel}` : "No domain data yet",
    },
    {
      key: "days",
      label: "Activity days",
      value: workspaceDomainsCountLabel(directory?.total_active_days),
      hint: "Distinct active days across the selected domains",
    },
  ];
}

/** Header description from the visible scope and the authoritative totals. */
export function workspaceDomainsSummary(
  directory: WorkspaceDomains | undefined,
  domain: WorkspaceDomain | undefined,
  projectScoped: boolean,
): string {
  const scope = [
    workspaceDomainsDomainChipLabel(domain),
    ...(projectScoped ? ["one project"] : ["all projects"]),
  ].join(" · ");
  return `${workspaceDomainsCountLabel(directory?.total_records)} records · ${scope}`;
}

/** True when the snapshot carries any record or active day (totals win). */
export function hasWorkspaceDomainsData(directory?: WorkspaceDomains): boolean {
  return (
    count(directory?.total_records) > 0 ||
    count(directory?.total_active_days) > 0 ||
    workspaceDomainsRows(directory).some((row) => row.active)
  );
}

/** Scope-aware empty-state copy for the directory. */
export function workspaceDomainsEmptyDescription(
  domain: WorkspaceDomain | undefined,
  projectScoped: boolean,
): string {
  const scope = projectScoped ? "in this project" : "across the workspace";
  return domain
    ? `The ${WORKSPACE_DOMAIN_LABELS[domain].toLowerCase()} domain has no indexed records ${scope} yet. Counts appear as assets, jobs and conversations are created.`
    : `No domain has indexed records ${scope} yet. Counts appear as assets, jobs and conversations are created.`;
}

/** Compact relative "generated at" label for the directory footer. */
export function workspaceDomainsGeneratedAtLabel(
  directory?: WorkspaceDomains,
  now: number = Date.now(),
): string {
  if (!directory?.generated_at) return "";
  return formatRelative(directory.generated_at, now);
}

/** Whole-scope project chips; `projectId: undefined` is the unscoped "All" chip. */
export interface WorkspaceDomainsScopeChip {
  readonly key: string;
  readonly label: string;
  readonly projectId: string | undefined;
}

/** Build project-scope chips from the authoritative project list, deduplicated by id. */
export function workspaceDomainsScopeChips(
  projects: readonly Project[] | undefined,
): readonly WorkspaceDomainsScopeChip[] {
  const chips: WorkspaceDomainsScopeChip[] = [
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
