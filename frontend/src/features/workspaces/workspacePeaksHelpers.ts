/**
 * Display models for the authoritative workspace peak-activity directory (C709
 * backend / C712 mocks follow-up of `GET /workspace/peaks`). Every value rendered
 * by `WorkspacePeaksPanel` is derived here from the raw `WorkspacePeaks` payload
 * so loading/error/missing/empty/populated states stay consistent across mock and
 * live transports and the JSX stays free of inline derivation.
 *
 * The directory is zero-filled over the canonical 23-domain vocabulary: each
 * domain reports its busiest active day and that day's record count from its own
 * `/{domain}/calendar` derivation (latest ISO date wins count ties), while
 * `total_peak_records` and `busiest_day` describe the whole filtered scope and
 * are never bounded. A `domain` filter narrows to one domain and a `project_id`
 * scope drops the five global domains (they are emitted as zero rows). Canonical
 * labels and scope chips are reused from `workspaceDomainsHelpers` so the peak
 * directory cannot drift from the record directory. Helpers tolerate `undefined`
 * (query not settled / failed) and return zero-filled, render-safe values.
 */

import type {
  WorkspacePeakEntry,
  WorkspacePeaks,
  WorkspacePeaksOptions,
} from "../../lib/workspacePeaks";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import { WORKSPACE_DOMAINS, type WorkspaceDomain } from "../../lib/workspaceDomains";
import {
  WORKSPACE_DOMAIN_FILTERS,
  WORKSPACE_DOMAIN_LABELS,
  workspaceDomainsCountLabel,
  workspaceDomainsDomainChipLabel,
  workspaceDomainsScopeChips,
  type WorkspaceDomainsScopeChip,
} from "./workspaceDomainsHelpers";

/** Reusable canonical vocabulary: one chip label per domain, all-domains first. */
export const WORKSPACE_PEAK_FILTERS = WORKSPACE_DOMAIN_FILTERS;
export const WORKSPACE_PEAK_LABELS = WORKSPACE_DOMAIN_LABELS;
export const workspacePeaksDomainChipLabel = workspaceDomainsDomainChipLabel;
export const workspacePeaksScopeChips = workspaceDomainsScopeChips;
export type WorkspacePeaksScopeChip = WorkspaceDomainsScopeChip;

/**
 * Hook query options from the active domain filter and project scope. Blank
 * project scopes are omitted so the endpoint sees the unscoped directory; a
 * present domain is forwarded verbatim (the helper only offers valid values).
 */
export function buildWorkspacePeaksOptions(
  domain: WorkspaceDomain | undefined,
  projectId: string | undefined,
): WorkspacePeaksOptions {
  const trimmed = projectId?.trim();
  return {
    ...(domain ? { domain } : {}),
    ...(trimmed ? { projectId: trimmed } : {}),
  };
}

/** Count labels share the canonical thousands-separated formatter. */
export const workspacePeaksCountLabel = workspaceDomainsCountLabel;

const dayFormatter = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeZone: "UTC",
});

/** Absolute UTC day label for a `YYYY-MM-DD` peak signal; null-safe. */
export function workspacePeaksDayLabel(value: string | null | undefined): string {
  if (!value || typeof value !== "string") return "No activity";
  const timestamp = Date.parse(value);
  if (Number.isNaN(timestamp)) return "No activity";
  return dayFormatter.format(new Date(timestamp));
}

/** One zero-filled row of the canonical per-domain peak directory. */
export interface WorkspacePeaksRow {
  readonly domain: WorkspaceDomain;
  readonly label: string;
  readonly peakCount: number;
  readonly peakCountLabel: string;
  readonly peakDay: string | null;
  readonly peakDayLabel: string;
  /** Fraction of the summed peak counts, 0 for an empty directory. */
  readonly peakShare: number;
  /** Pre-rounded CSS width for the peak-share bar (rendered verbatim by JSX). */
  readonly barWidth: string;
  readonly tone: BadgeTone;
  readonly active: boolean;
}

function count(value: number | undefined): number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : 0;
}

function day(value: string | null | undefined): string | null {
  return typeof value === "string" && value && !Number.isNaN(Date.parse(value)) ? value : null;
}

/**
 * Map the directory into 23 render-ready rows in canonical order. Domains absent
 * from `peaks` are zero-filled (the endpoint always sends them, but a partial or
 * older payload must still render); malformed entries and duplicates cannot
 * inflate a bucket. Tones are derived from the descending peak-count rank so the
 * two busiest active domains are highlighted consistently.
 */
export function workspacePeaksRows(directory?: WorkspacePeaks): readonly WorkspacePeaksRow[] {
  const counts = new Map<WorkspaceDomain, number>();
  const recency = new Map<WorkspaceDomain, string | null>();
  for (const entry of directory?.peaks ?? []) {
    if (!entry || !WORKSPACE_DOMAINS.includes(entry.domain)) continue;
    // First occurrence wins so a malformed duplicate cannot inflate a bucket.
    if (counts.has(entry.domain)) continue;
    const wire = entry as WorkspacePeakEntry;
    counts.set(entry.domain, count(wire.peak_count));
    recency.set(entry.domain, day(wire.peak_day));
  }
  const rows: WorkspacePeaksRow[] = WORKSPACE_DOMAINS.map((domain) => {
    const peakCount = counts.get(domain) ?? 0;
    const peakDay = recency.get(domain) ?? null;
    return {
      domain,
      label: WORKSPACE_DOMAIN_LABELS[domain],
      peakCount,
      peakCountLabel: workspacePeaksCountLabel(peakCount),
      peakDay,
      peakDayLabel: workspacePeaksDayLabel(peakDay),
      peakShare: 0,
      barWidth: "0%",
      tone: "neutral" as BadgeTone,
      active: peakCount > 0 || peakDay !== null,
    };
  });
  const sum = rows.reduce((total, row) => total + row.peakCount, 0);
  const ranked = rows
    .filter((row) => row.active)
    .slice()
    .sort(
      (a, b) =>
        b.peakCount - a.peakCount ||
        (b.peakDay ?? "").localeCompare(a.peakDay ?? "") ||
        a.domain.localeCompare(b.domain),
    );
  const accentDomains = new Set(ranked.slice(0, 1).map((row) => row.domain));
  const infoDomains = new Set(ranked.slice(1, 2).map((row) => row.domain));
  return rows.map((row) => {
    const share = sum > 0 ? row.peakCount / sum : 0;
    const tone: BadgeTone = !row.active
      ? "neutral"
      : accentDomains.has(row.domain)
        ? "accent"
        : infoDomains.has(row.domain)
          ? "info"
          : "neutral";
    return {
      ...row,
      peakShare: share,
      barWidth: `${Math.round(share * 100)}%`,
      tone,
    };
  });
}

/** Active domains only, busiest peak first (ties broken by day then domain id). */
export function workspacePeaksTopDomains(
  directory?: WorkspacePeaks,
): readonly WorkspacePeaksRow[] {
  return workspacePeaksRows(directory)
    .filter((row) => row.active)
    .slice()
    .sort(
      (a, b) =>
        b.peakCount - a.peakCount ||
        (b.peakDay ?? "").localeCompare(a.peakDay ?? "") ||
        a.domain.localeCompare(b.domain),
    );
}

/** One headline card above the breakdown. */
export interface WorkspacePeaksCard {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

/** Four summary cards derived from the authoritative totals and zero-filled rows. */
export function workspacePeaksCards(directory?: WorkspacePeaks): readonly WorkspacePeaksCard[] {
  const rows = workspacePeaksRows(directory);
  const active = rows.filter((row) => row.active);
  const top = workspacePeaksTopDomains(directory)[0];
  return [
    {
      key: "records",
      label: "Peak records",
      value: workspacePeaksCountLabel(directory?.total_peak_records),
      hint: "Whole scope before any domain/project filter is applied",
    },
    {
      key: "active",
      label: "Active domains",
      value: `${active.length} / ${WORKSPACE_DOMAINS.length}`,
      hint: "Domains reporting a busiest active day",
    },
    {
      key: "busiest",
      label: "Busiest day",
      value: workspacePeaksDayLabel(directory?.busiest_day),
      hint: "Newest busiest day across the selected domains",
    },
    {
      key: "top",
      label: "Top domain",
      value: top?.label ?? "—",
      hint: top ? `${top.peakCountLabel} records · ${top.peakDayLabel}` : "No peak data yet",
    },
  ];
}

/** Header description from the visible scope and the authoritative totals. */
export function workspacePeaksSummary(
  directory: WorkspacePeaks | undefined,
  domain: WorkspaceDomain | undefined,
  projectScoped: boolean,
): string {
  const scope = [
    workspacePeaksDomainChipLabel(domain),
    ...(projectScoped ? ["one project"] : ["all projects"]),
  ].join(" · ");
  return `${workspacePeaksCountLabel(directory?.total_peak_records)} peak records · ${scope}`;
}

/** True when the snapshot carries any peak signal (totals win). */
export function hasWorkspacePeaksData(directory?: WorkspacePeaks): boolean {
  return (
    count(directory?.total_peak_records) > 0 ||
    Boolean(day(directory?.busiest_day)) ||
    workspacePeaksRows(directory).some((row) => row.active)
  );
}

/** Scope-aware empty-state copy for the peak directory. */
export function workspacePeaksEmptyDescription(
  domain: WorkspaceDomain | undefined,
  projectScoped: boolean,
): string {
  const scope = projectScoped ? "in this project" : "across the workspace";
  return domain
    ? `The ${WORKSPACE_DOMAIN_LABELS[domain].toLowerCase()} domain has no busiest day ${scope} yet. Peaks appear as assets, jobs and conversations are created.`
    : `No domain has a busiest day ${scope} yet. Peaks appear as assets, jobs and conversations are created.`;
}

/** Compact relative "generated at" label for the directory footer. */
export function workspacePeaksGeneratedAtLabel(
  directory?: WorkspacePeaks,
  now: number = Date.now(),
): string {
  if (!directory?.generated_at) return "";
  return formatRelative(directory.generated_at, now);
}
