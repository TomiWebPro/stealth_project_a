/**
 * Display models for the authoritative workspace feed directory (C707 backend /
 * C708 mocks follow-up of `GET /workspace/feeds`). Every value rendered by
 * `WorkspaceFeedsPanel` is derived here from the raw `WorkspaceFeeds` payload so
 * loading/error/missing/empty/populated states stay consistent across mock and
 * live transports and the JSX stays free of inline derivation.
 *
 * The directory is zero-filled over the canonical 23-domain vocabulary: each
 * feed reports its whole-scope `/{domain}/feed` total and its newest active day
 * from `/{domain}/calendar`. A `domain` filter narrows to one feed and a
 * `project_id` scope drops the five global domains (they are emitted as zero
 * rows). Canonical labels and scope chips are reused from `workspaceDomainsHelpers`
 * so the feed directory cannot drift from the record directory. Helpers tolerate
 * `undefined` (query not settled / failed) and return zero-filled, render-safe
 * values.
 */

import type { WorkspaceFeedEntry, WorkspaceFeeds } from "../../lib/workspaceFeeds";
import type { WorkspaceFeedsOptions } from "../../lib/workspaceFeeds";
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
export const WORKSPACE_FEED_FILTERS = WORKSPACE_DOMAIN_FILTERS;
export const WORKSPACE_FEED_LABELS = WORKSPACE_DOMAIN_LABELS;
export const workspaceFeedsDomainChipLabel = workspaceDomainsDomainChipLabel;
export const workspaceFeedsScopeChips = workspaceDomainsScopeChips;
export type WorkspaceFeedsScopeChip = WorkspaceDomainsScopeChip;

/**
 * Hook query options from the active domain filter and project scope. Blank
 * project scopes are omitted so the endpoint sees the unscoped directory; a
 * present domain is forwarded verbatim (the helper only offers valid values).
 */
export function buildWorkspaceFeedsOptions(
  domain: WorkspaceDomain | undefined,
  projectId: string | undefined,
): WorkspaceFeedsOptions {
  const trimmed = projectId?.trim();
  return {
    ...(domain ? { domain } : {}),
    ...(trimmed ? { projectId: trimmed } : {}),
  };
}

/** Count labels share the canonical thousands-separated formatter. */
export const workspaceFeedsCountLabel = workspaceDomainsCountLabel;

const dayFormatter = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeZone: "UTC",
});

/** Absolute UTC day label for a `YYYY-MM-DD` recency signal; null-safe. */
export function workspaceFeedsDayLabel(value: string | null | undefined): string {
  if (!value || typeof value !== "string") return "No activity";
  const timestamp = Date.parse(value);
  if (Number.isNaN(timestamp)) return "No activity";
  return dayFormatter.format(new Date(timestamp));
}

/** One zero-filled row of the canonical per-domain feed-size/recency directory. */
export interface WorkspaceFeedsRow {
  readonly domain: WorkspaceDomain;
  readonly label: string;
  readonly total: number;
  readonly totalLabel: string;
  readonly newestDay: string | null;
  readonly newestDayLabel: string;
  /** Fraction of the summed feed totals, 0 for an empty directory. */
  readonly totalShare: number;
  /** Pre-rounded CSS width for the total-share bar (rendered verbatim by JSX). */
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
 * from `feeds` are zero-filled (the endpoint always sends them, but a partial or
 * older payload must still render); malformed entries and duplicates cannot
 * inflate a bucket. Tones are derived from the descending total rank so the two
 * largest active feeds are highlighted consistently.
 */
export function workspaceFeedsRows(directory?: WorkspaceFeeds): readonly WorkspaceFeedsRow[] {
  const totals = new Map<WorkspaceDomain, number>();
  const recency = new Map<WorkspaceDomain, string | null>();
  for (const entry of directory?.feeds ?? []) {
    if (!entry || !WORKSPACE_DOMAINS.includes(entry.domain)) continue;
    // First occurrence wins so a malformed duplicate cannot inflate a bucket.
    if (totals.has(entry.domain)) continue;
    const wire = entry as WorkspaceFeedEntry;
    totals.set(entry.domain, count(wire.total));
    recency.set(entry.domain, day(wire.newest_day));
  }
  const rows: WorkspaceFeedsRow[] = WORKSPACE_DOMAINS.map((domain) => {
    const totalCount = totals.get(domain) ?? 0;
    const newestDay = recency.get(domain) ?? null;
    return {
      domain,
      label: WORKSPACE_DOMAIN_LABELS[domain],
      total: totalCount,
      totalLabel: workspaceFeedsCountLabel(totalCount),
      newestDay,
      newestDayLabel: workspaceFeedsDayLabel(newestDay),
      totalShare: 0,
      barWidth: "0%",
      tone: "neutral" as BadgeTone,
      active: totalCount > 0 || newestDay !== null,
    };
  });
  const sum = rows.reduce((total, row) => total + row.total, 0);
  const ranked = rows
    .filter((row) => row.active)
    .slice()
    .sort(
      (a, b) =>
        b.total - a.total ||
        (b.newestDay ?? "").localeCompare(a.newestDay ?? "") ||
        a.domain.localeCompare(b.domain),
    );
  const accentDomains = new Set(ranked.slice(0, 1).map((row) => row.domain));
  const infoDomains = new Set(ranked.slice(1, 2).map((row) => row.domain));
  return rows.map((row) => {
    const share = sum > 0 ? row.total / sum : 0;
    const tone: BadgeTone = !row.active
      ? "neutral"
      : accentDomains.has(row.domain)
        ? "accent"
        : infoDomains.has(row.domain)
          ? "info"
          : "neutral";
    return {
      ...row,
      totalShare: share,
      barWidth: `${Math.round(share * 100)}%`,
      tone,
    };
  });
}

/** Active feeds only, largest total first (ties broken by recency then domain id). */
export function workspaceFeedsTopFeeds(
  directory?: WorkspaceFeeds,
): readonly WorkspaceFeedsRow[] {
  return workspaceFeedsRows(directory)
    .filter((row) => row.active)
    .slice()
    .sort(
      (a, b) =>
        b.total - a.total ||
        (b.newestDay ?? "").localeCompare(a.newestDay ?? "") ||
        a.domain.localeCompare(b.domain),
    );
}

/** One headline card above the breakdown. */
export interface WorkspaceFeedsCard {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

/** Four summary cards derived from the authoritative totals and zero-filled rows. */
export function workspaceFeedsCards(
  directory?: WorkspaceFeeds,
): readonly WorkspaceFeedsCard[] {
  const rows = workspaceFeedsRows(directory);
  const active = rows.filter((row) => row.active);
  const top = workspaceFeedsTopFeeds(directory)[0];
  return [
    {
      key: "items",
      label: "Indexed feed items",
      value: workspaceFeedsCountLabel(directory?.total_items),
      hint: "Whole scope before any domain/project filter is applied",
    },
    {
      key: "active",
      label: "Active feeds",
      value: `${active.length} / ${WORKSPACE_DOMAINS.length}`,
      hint: "Feeds reporting items or a newest active day",
    },
    {
      key: "top",
      label: "Largest feed",
      value: top?.label ?? "—",
      hint: top ? `${top.totalLabel} items · ${top.newestDayLabel}` : "No feed data yet",
    },
    {
      key: "latest",
      label: "Latest activity",
      value: workspaceFeedsDayLabel(directory?.latest_day),
      hint: "Newest active day across the selected feeds",
    },
  ];
}

/** Header description from the visible scope and the authoritative totals. */
export function workspaceFeedsSummary(
  directory: WorkspaceFeeds | undefined,
  domain: WorkspaceDomain | undefined,
  projectScoped: boolean,
): string {
  const scope = [
    workspaceFeedsDomainChipLabel(domain),
    ...(projectScoped ? ["one project"] : ["all projects"]),
  ].join(" · ");
  return `${workspaceFeedsCountLabel(directory?.total_items)} items · ${scope}`;
}

/** True when the snapshot carries any item or recency signal (totals win). */
export function hasWorkspaceFeedsData(directory?: WorkspaceFeeds): boolean {
  return (
    count(directory?.total_items) > 0 ||
    Boolean(day(directory?.latest_day)) ||
    workspaceFeedsRows(directory).some((row) => row.active)
  );
}

/** Scope-aware empty-state copy for the feed directory. */
export function workspaceFeedsEmptyDescription(
  domain: WorkspaceDomain | undefined,
  projectScoped: boolean,
): string {
  const scope = projectScoped ? "in this project" : "across the workspace";
  return domain
    ? `The ${WORKSPACE_DOMAIN_LABELS[domain].toLowerCase()} feed has no items ${scope} yet. Items appear as assets, jobs and conversations are created.`
    : `No feed has items ${scope} yet. Items appear as assets, jobs and conversations are created.`;
}

/** Compact relative "generated at" label for the directory footer. */
export function workspaceFeedsGeneratedAtLabel(
  directory?: WorkspaceFeeds,
  now: number = Date.now(),
): string {
  if (!directory?.generated_at) return "";
  return formatRelative(directory.generated_at, now);
}
