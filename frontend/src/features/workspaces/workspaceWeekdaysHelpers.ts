/**
 * Display models for the authoritative workspace weekday-profile directory
 * (`GET /workspace/weekdays`, backend C721 / mocks C723 / CI C725). Every value
 * rendered by `WorkspaceWeekdaysPanel` is derived here from the raw snapshot so
 * mock and live mode stay consistent and JSX never performs data derivation.
 *
 * The response is zero-filled over the canonical 23-domain vocabulary. Each
 * domain carries seven Monday-first weighted record buckets, a canonical peak
 * weekday (earliest weekday wins ties) and a distinct active-day count. A domain
 * filter narrows the query, a project scope zeroes global/org domains, and a
 * trailing window (1..365 days) bounds all buckets. Helpers tolerate missing and
 * malformed fields and always return render-safe zero-filled values.
 */

import type { WorkspaceDomain } from "../../lib/workspaceDomains";
import type {
  WorkspaceWeekday,
  WorkspaceWeekdayEntry,
  WorkspaceWeekdays,
} from "../../lib/types";
import type { WorkspaceWeekdaysOptions } from "../../lib/workspaceWeekdays";
import {
  DEFAULT_WORKSPACE_WEEKDAY_WINDOW,
  MAX_WORKSPACE_WEEKDAY_WINDOW,
  WORKSPACE_WEEKDAY_DOMAINS,
  WORKSPACE_WEEKDAY_ORDER,
} from "../../lib/workspaceWeekdays";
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

/** Canonical vocabulary reused by the filter select and directory rows. */
export const WORKSPACE_WEEKDAY_FILTERS = WORKSPACE_DOMAIN_FILTERS;
export const WORKSPACE_WEEKDAY_LABELS = WORKSPACE_DOMAIN_LABELS;
export const WORKSPACE_WEEKDAY_DOMAINS_UI = WORKSPACE_WEEKDAY_DOMAINS;
export const workspaceWeekdaysDomainChipLabel = workspaceDomainsDomainChipLabel;
export const workspaceWeekdaysScopeChips = workspaceDomainsScopeChips;
export type WorkspaceWeekdaysScopeChip = WorkspaceDomainsScopeChip;
export const workspaceWeekdaysCountLabel = workspaceDomainsCountLabel;
export const workspaceWeekdaysActiveDaysLabel = workspaceDomainsDaysLabel;

/** Monday-first display vocabulary matching the wire contract. */
export const WORKSPACE_WEEKDAY_NAMES: Readonly<Record<WorkspaceWeekday, string>> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

export const WORKSPACE_WEEKDAY_SHORT_NAMES: Readonly<Record<WorkspaceWeekday, string>> = {
  mon: "Mon",
  tue: "Tue",
  wed: "Wed",
  thu: "Thu",
  fri: "Fri",
  sat: "Sat",
  sun: "Sun",
};

/** Bounded, useful windows offered by the panel (authoritative default is 90d). */
export const WORKSPACE_WEEKDAY_WINDOWS: readonly number[] = [7, 14, 30, 60, 90, 180, 365];

/** Clamp a UI value to the authoritative integer range, defaulting safely. */
export function normalizeWorkspaceWeekdayWindow(value: number | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return DEFAULT_WORKSPACE_WEEKDAY_WINDOW;
  return Math.min(MAX_WORKSPACE_WEEKDAY_WINDOW, Math.max(1, Math.trunc(value)));
}

/** Build hook options without forwarding blank scopes or invalid windows. */
export function buildWorkspaceWeekdaysOptions(
  domain: WorkspaceDomain | undefined,
  projectId: string | undefined,
  window: number,
): WorkspaceWeekdaysOptions {
  const trimmed = projectId?.trim();
  return {
    ...(domain ? { domain } : {}),
    ...(trimmed ? { projectId: trimmed } : {}),
    window: normalizeWorkspaceWeekdayWindow(window),
  };
}

/** Compact window chip label (for example `90d`). */
export function workspaceWeekdaysWindowChipLabel(value: number): string {
  return `${normalizeWorkspaceWeekdayWindow(value)}d`;
}

function count(value: number | undefined): number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : 0;
}

function asWeekday(value: unknown): WorkspaceWeekday | undefined {
  return typeof value === "string" && WORKSPACE_WEEKDAY_ORDER.includes(value as WorkspaceWeekday)
    ? (value as WorkspaceWeekday)
    : undefined;
}

/** Friendly canonical weekday label; unknown/missing values have no peak. */
export function workspaceWeekdayLabel(weekday: WorkspaceWeekday | null | undefined): string {
  return weekday && WORKSPACE_WEEKDAY_NAMES[weekday] ? WORKSPACE_WEEKDAY_NAMES[weekday] : "No activity";
}

/** Compact weekday label for chart axes. */
export function workspaceWeekdayShortLabel(weekday: WorkspaceWeekday | null | undefined): string {
  return weekday && WORKSPACE_WEEKDAY_SHORT_NAMES[weekday]
    ? WORKSPACE_WEEKDAY_SHORT_NAMES[weekday]
    : "—";
}

/** One zero-filled weekday bucket in a render-ready domain profile. */
export interface WorkspaceWeekdaysBucket {
  readonly weekday: WorkspaceWeekday;
  readonly label: string;
  readonly shortLabel: string;
  readonly count: number;
  readonly countLabel: string;
  readonly isPeak: boolean;
}

/** One canonical per-domain row with seven buckets and derived share/tone. */
export interface WorkspaceWeekdaysRow {
  readonly domain: WorkspaceDomain;
  readonly label: string;
  readonly buckets: readonly WorkspaceWeekdaysBucket[];
  readonly totalRecords: number;
  readonly totalRecordsLabel: string;
  readonly peakWeekday: WorkspaceWeekday | null;
  readonly peakWeekdayLabel: string;
  readonly activeDays: number;
  readonly activeDaysLabel: string;
  readonly summaryLabel: string;
  readonly recordsShare: number;
  readonly barWidth: string;
  readonly tone: BadgeTone;
  readonly active: boolean;
}

interface Profile {
  readonly counts: readonly number[];
  readonly peak: WorkspaceWeekday | null;
  readonly activeDays: number;
}

function emptyProfile(): Profile {
  return { counts: [0, 0, 0, 0, 0, 0, 0], peak: null, activeDays: 0 };
}

function readProfile(entry: WorkspaceWeekdayEntry): Profile {
  const counts = [0, 0, 0, 0, 0, 0, 0];
  const seen = new Set<WorkspaceWeekday>();
  for (const bucket of entry?.by_weekday ?? []) {
    if (!bucket || !asWeekday(bucket.weekday)) continue;
    const index = WORKSPACE_WEEKDAY_ORDER.indexOf(bucket.weekday);
    // First occurrence wins so duplicate/malformed buckets cannot inflate a row.
    if (seen.has(bucket.weekday)) continue;
    seen.add(bucket.weekday);
    counts[index] = count(bucket.count);
  }
  let peakIndex = -1;
  for (let index = 0; index < counts.length; index += 1) {
    if (peakIndex < 0 || (counts[index] ?? 0) > (counts[peakIndex] ?? 0)) peakIndex = index;
  }
  const derivedPeak =
    peakIndex >= 0 && (counts[peakIndex] ?? 0) > 0 ? WORKSPACE_WEEKDAY_ORDER[peakIndex] ?? null : null;
  // Prefer the authoritative peak only when it agrees with the rendered counts.
  const wirePeak = asWeekday(entry?.peak_weekday);
  const peak = wirePeak && counts[WORKSPACE_WEEKDAY_ORDER.indexOf(wirePeak)] === counts[peakIndex]
    ? wirePeak
    : derivedPeak;
  return { counts, peak, activeDays: count(entry?.active_days) };
}

function buckets(profile: Profile): readonly WorkspaceWeekdaysBucket[] {
  return WORKSPACE_WEEKDAY_ORDER.map((weekday, index) => {
    const value = profile.counts[index] ?? 0;
    return {
      weekday,
      label: WORKSPACE_WEEKDAY_NAMES[weekday] ?? weekday,
      shortLabel: WORKSPACE_WEEKDAY_SHORT_NAMES[weekday] ?? weekday,
      count: value,
      countLabel: workspaceWeekdaysCountLabel(value),
      isPeak: profile.peak === weekday,
    };
  });
}

/**
 * Map the snapshot into 23 zero-filled canonical rows. Missing/unknown domains
 * and malformed values cannot inflate totals; the top two active domains receive
 * accent tones using record count, active days and domain-id tie-breaks.
 */
export function workspaceWeekdaysRows(directory?: WorkspaceWeekdays): readonly WorkspaceWeekdaysRow[] {
  const profiles = new Map<WorkspaceDomain, Profile>();
  for (const entry of directory?.weekdays ?? []) {
    if (!entry || !WORKSPACE_WEEKDAY_DOMAINS.includes(entry.domain)) continue;
    if (profiles.has(entry.domain)) continue;
    profiles.set(entry.domain, readProfile(entry));
  }
  const rows: WorkspaceWeekdaysRow[] = WORKSPACE_WEEKDAY_DOMAINS.map((domain) => {
    const profile = profiles.get(domain) ?? emptyProfile();
    const total = profile.counts.reduce((sum, value) => sum + value, 0);
    return {
      domain,
      label: WORKSPACE_DOMAIN_LABELS[domain],
      buckets: buckets(profile),
      totalRecords: total,
      totalRecordsLabel: workspaceWeekdaysCountLabel(total),
      peakWeekday: profile.peak,
      peakWeekdayLabel: workspaceWeekdayLabel(profile.peak),
      activeDays: profile.activeDays,
      activeDaysLabel: workspaceWeekdaysActiveDaysLabel(profile.activeDays),
      summaryLabel: `${workspaceWeekdaysCountLabel(total)} records · ${workspaceWeekdaysActiveDaysLabel(profile.activeDays)}`,
      recordsShare: 0,
      barWidth: "0%",
      tone: "neutral",
      active: total > 0 || profile.activeDays > 0,
    };
  });
  const total = rows.reduce((sum, row) => sum + row.totalRecords, 0);
  const ranked = rows
    .filter((row) => row.active)
    .slice()
    .sort(
      (a, b) =>
        b.totalRecords - a.totalRecords ||
        b.activeDays - a.activeDays ||
        a.domain.localeCompare(b.domain),
    );
  const accentDomains = new Set(ranked.slice(0, 1).map((row) => row.domain));
  const infoDomains = new Set(ranked.slice(1, 2).map((row) => row.domain));
  return rows.map((row) => {
    const share = total > 0 ? row.totalRecords / total : 0;
    const tone: BadgeTone = !row.active
      ? "neutral"
      : accentDomains.has(row.domain)
        ? "accent"
        : infoDomains.has(row.domain)
          ? "info"
          : "neutral";
    return { ...row, recordsShare: share, barWidth: `${Math.round(share * 100)}%`, tone };
  });
}

/** Active domains only, largest weighted record count first. */
export function workspaceWeekdaysTopDomains(
  directory?: WorkspaceWeekdays,
): readonly WorkspaceWeekdaysRow[] {
  return workspaceWeekdaysRows(directory)
    .filter((row) => row.active)
    .slice()
    .sort(
      (a, b) =>
        b.totalRecords - a.totalRecords ||
        b.activeDays - a.activeDays ||
        a.domain.localeCompare(b.domain),
    );
}

/** One Monday-first chart row aggregated across the canonical domain profiles. */
export interface WorkspaceWeekdaysDistributionRow {
  readonly weekday: WorkspaceWeekday;
  readonly label: string;
  readonly shortLabel: string;
  readonly count: number;
  readonly countLabel: string;
  readonly share: number;
  readonly barWidth: string;
  readonly isPeak: boolean;
}

/**
 * Aggregate the zero-filled domain rows into seven weighted weekday bars. Peak
 * ties use canonical Monday-first order, matching the authoritative endpoint.
 */
export function workspaceWeekdaysDistribution(
  directory?: WorkspaceWeekdays,
): readonly WorkspaceWeekdaysDistributionRow[] {
  const rows = workspaceWeekdaysRows(directory);
  const totals = WORKSPACE_WEEKDAY_ORDER.map((_, index) =>
    rows.reduce((sum, row) => sum + (row.buckets[index]?.count ?? 0), 0),
  );
  const sum = totals.reduce((total, value) => total + value, 0);
  let peakIndex = -1;
  for (let index = 0; index < totals.length; index += 1) {
    if (peakIndex < 0 || (totals[index] ?? 0) > (totals[peakIndex] ?? 0)) peakIndex = index;
  }
  const peak = peakIndex >= 0 && (totals[peakIndex] ?? 0) > 0 ? peakIndex : -1;
  return WORKSPACE_WEEKDAY_ORDER.map((weekday, index) => {
    const value = totals[index] ?? 0;
    const share = sum > 0 ? value / sum : 0;
    return {
      weekday,
      label: WORKSPACE_WEEKDAY_NAMES[weekday] ?? weekday,
      shortLabel: WORKSPACE_WEEKDAY_SHORT_NAMES[weekday] ?? weekday,
      count: value,
      countLabel: workspaceWeekdaysCountLabel(value),
      share,
      barWidth: `${Math.round(share * 100)}%`,
      isPeak: index === peak,
    };
  });
}

/** One headline card above the weekday breakdown. */
export interface WorkspaceWeekdaysCard {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

/** Four summary cards from authoritative totals plus zero-filled domain rows. */
export function workspaceWeekdaysCards(directory?: WorkspaceWeekdays): readonly WorkspaceWeekdaysCard[] {
  const rows = workspaceWeekdaysRows(directory);
  const active = rows.filter((row) => row.active);
  const activeDays = rows.reduce((sum, row) => sum + row.activeDays, 0);
  return [
    {
      key: "records",
      label: "Window records",
      value: workspaceWeekdaysCountLabel(directory?.total_records),
      hint: "Weighted records across the selected domains",
    },
    {
      key: "active",
      label: "Active domains",
      value: `${active.length} / ${WORKSPACE_WEEKDAY_DOMAINS.length}`,
      hint: "Domains with weekday records or active days",
    },
    {
      key: "busiest",
      label: "Busiest weekday",
      value: workspaceWeekdayLabel(directory?.busiest_weekday),
      hint: "Whole-scope peak; Monday wins count ties",
    },
    {
      key: "days",
      label: "Active days",
      value: workspaceWeekdaysCountLabel(activeDays),
      hint: "Distinct activity days summed across domains",
    },
  ];
}

/** Header summary from the visible scope, authoritative total and window. */
export function workspaceWeekdaysSummary(
  directory: WorkspaceWeekdays | undefined,
  domain: WorkspaceDomain | undefined,
  projectScoped: boolean,
  window: number,
): string {
  const scope = [
    workspaceWeekdaysDomainChipLabel(domain),
    ...(projectScoped ? ["one project"] : ["all projects"]),
  ].join(" · ");
  return `${workspaceWeekdaysCountLabel(directory?.total_records)} records · ${scope} · last ${normalizeWorkspaceWeekdayWindow(window)}d`;
}

/** True when the snapshot carries a total or any per-domain activity signal. */
export function hasWorkspaceWeekdaysData(directory?: WorkspaceWeekdays): boolean {
  return (
    count(directory?.total_records) > 0 ||
    Boolean(asWeekday(directory?.busiest_weekday)) ||
    workspaceWeekdaysRows(directory).some((row) => row.active)
  );
}

/** Scope-aware empty-state copy for the weekday directory. */
export function workspaceWeekdaysEmptyDescription(
  domain: WorkspaceDomain | undefined,
  projectScoped: boolean,
): string {
  const scope = projectScoped ? "in this project" : "across the workspace";
  return domain
    ? `The ${WORKSPACE_DOMAIN_LABELS[domain].toLowerCase()} domain has no weekday activity ${scope} in this window. Profiles appear as assets, jobs and conversations are created.`
    : `No domain has weekday activity ${scope} in this window. Profiles appear as assets, jobs and conversations are created.`;
}

/** Compact relative generated-at label for the panel footer. */
export function workspaceWeekdaysGeneratedAtLabel(
  directory?: WorkspaceWeekdays,
  now: number = Date.now(),
): string {
  if (!directory?.generated_at) return "";
  return formatRelative(directory.generated_at, now);
}

/** Type guard for consumers that need to normalize an untrusted peak. */
export function isWorkspaceWeekday(value: unknown): value is WorkspaceWeekday {
  return asWeekday(value) !== undefined;
}
