/**
 * Display models for the authoritative workspace operational-health snapshot
 * (C577/C579/C580 follow-up). Every value rendered by `WorkspaceHealthPanel`
 * is derived here from the raw `WorkspaceHealth` payload so empty, partial,
 * over-quota and populated states stay consistent across mock and live
 * transports and JSX stays free of inline derivation.
 *
 * All helpers tolerate `undefined` (query not settled / failed) and return
 * zero-filled, render-safe values. The byte, provider-status, job-status and
 * relative-time formatters are reused from the canonical feature helpers so
 * this view cannot drift from the storage, provider, job and feed panels.
 */

import type { WorkspaceHealthOptions } from "../../lib/workspaceHealth";
import type { WorkspaceHealth } from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative, jobStatusTone, providerStatusTone } from "../home/format";
import { formatBytes } from "../storage/storageHelpers";

export { formatBytes } from "../storage/storageHelpers";

/** Hook query options from the active project scope. */
export function buildWorkspaceHealthOptions(projectId?: string): WorkspaceHealthOptions {
  return projectId ? { projectId } : {};
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

function count(value: number | undefined): number {
  return Number.isFinite(value) ? Math.max(0, value as number) : 0;
}

/** Rounded whole-number percentage from a 0..1 fraction (may exceed 100). */
function percent(value: number): number {
  return Number.isFinite(value) ? Math.round(value * 100) : 0;
}

export interface WorkspaceHealthHeadlineCard {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
  readonly tone: BadgeTone;
}

/** Four headline cards: provider fleet, active jobs, storage and extensions. */
export function workspaceHealthHeadlineCards(health?: WorkspaceHealth): WorkspaceHealthHeadlineCard[] {
  const providers = health?.providers;
  const jobs = health?.jobs;
  const storage = health?.storage;
  const extensions = health?.extensions;
  const available = count(providers?.available);
  const providerTotal = count(providers?.total);
  const active = count(jobs?.active);
  const failed = count(jobs?.failed);
  const overQuota = storage?.over_quota === true;
  const usedPercent = percent(storage?.utilization ?? 0);
  const enabled = count(extensions?.enabled);
  const installed = count(extensions?.installed);

  return [
    {
      key: "providers",
      label: "Available providers",
      value: String(available),
      hint: `of ${providerTotal} registered backends`,
      tone: available > 0 ? "success" : "danger",
    },
    {
      key: "jobs",
      label: "Active jobs",
      value: String(active),
      hint: failed > 0 ? `${failed} failed need attention` : "queued and running",
      tone: failed > 0 ? "warning" : active > 0 ? "info" : "neutral",
    },
    {
      key: "storage",
      label: "Storage used",
      value: `${usedPercent}%`,
      hint: `${formatBytes(storage?.used_bytes ?? 0)} of ${formatBytes(storage?.quota_bytes ?? 0)}`,
      tone: overQuota ? "danger" : "info",
    },
    {
      key: "extensions",
      label: "Enabled extensions",
      value: String(enabled),
      hint: `of ${installed} installed`,
      tone: enabled > 0 ? "success" : "neutral",
    },
  ];
}

export interface WorkspaceHealthBreakdownRow {
  readonly key: string;
  readonly label: string;
  readonly count: number;
  /** Share of the section total, rounded 0..100. */
  readonly percent: number;
  /** Clamped 0..1 fraction for a compact inline bar. */
  readonly fraction: number;
  readonly tone: BadgeTone;
}

/** Zero-filled provider-availability distribution with canonical status tones. */
export function providerHealthRows(health?: WorkspaceHealth): WorkspaceHealthBreakdownRow[] {
  const summary = health?.providers;
  const buckets = [
    ["available", "Available", count(summary?.available)] as const,
    ["degraded", "Degraded", count(summary?.degraded)] as const,
    ["unavailable", "Unavailable", count(summary?.unavailable)] as const,
  ];
  const total = buckets.reduce((sum, [, , value]) => sum + value, 0);
  return buckets.map(([key, label, value]) => {
    const fraction = total > 0 ? value / total : 0;
    return {
      key,
      label,
      count: value,
      fraction: clamp01(fraction),
      percent: percent(fraction),
      tone: providerStatusTone(key),
    };
  });
}

/** Zero-filled active/failed job distribution with canonical job-status tones. */
export function jobHealthRows(health?: WorkspaceHealth): WorkspaceHealthBreakdownRow[] {
  const summary = health?.jobs;
  const buckets = [
    ["queued", "Queued", count(summary?.queued)] as const,
    ["running", "Running", count(summary?.running)] as const,
    ["failed", "Failed", count(summary?.failed)] as const,
  ];
  const total = buckets.reduce((sum, [, , value]) => sum + value, 0);
  return buckets.map(([key, label, value]) => {
    const fraction = total > 0 ? value / total : 0;
    return {
      key,
      label,
      count: value,
      fraction: clamp01(fraction),
      percent: percent(fraction),
      tone: jobStatusTone(key),
    };
  });
}

/** Zero-filled extension-trust coverage as a share of installed extensions. */
export function extensionHealthRows(health?: WorkspaceHealth): WorkspaceHealthBreakdownRow[] {
  const summary = health?.extensions;
  const installed = count(summary?.installed);
  const buckets = [
    ["enabled", "Enabled", count(summary?.enabled)] as const,
    ["signed", "Signed", count(summary?.signed)] as const,
    ["verified", "Verified", count(summary?.verified)] as const,
  ];
  return buckets.map(([key, label, value]) => {
    const fraction = installed > 0 ? value / installed : 0;
    return {
      key,
      label,
      count: value,
      fraction: clamp01(fraction),
      percent: percent(fraction),
      tone: value > 0 ? "success" : "neutral",
    };
  });
}

export interface WorkspaceStorageModel {
  readonly usedLabel: string;
  readonly quotaLabel: string;
  readonly freeLabel: string;
  readonly objectCount: number;
  readonly usedPercent: number;
  /** Clamped 0..1 fraction for the determinate usage bar. */
  readonly fraction: number;
  readonly overQuota: boolean;
  readonly tone: BadgeTone;
}

/** Storage usage versus the configured quota, with clear over-quota signals. */
export function workspaceHealthStorageModel(health?: WorkspaceHealth): WorkspaceStorageModel {
  const storage = health?.storage;
  const used = count(storage?.used_bytes);
  const quota = count(storage?.quota_bytes);
  const overQuota = storage?.over_quota === true || (quota > 0 && used > quota);
  return {
    usedLabel: formatBytes(used),
    quotaLabel: formatBytes(quota),
    freeLabel: formatBytes(Math.max(0, quota - used)),
    objectCount: count(storage?.object_count),
    usedPercent: percent(storage?.utilization ?? (quota > 0 ? used / quota : 0)),
    fraction: clamp01(quota > 0 ? used / quota : 0),
    overQuota,
    tone: overQuota ? "danger" : used > 0 ? "info" : "neutral",
  };
}

export interface WorkspaceHealthIssueRow {
  readonly code: string;
  readonly message: string;
  readonly hint: string;
  /** Blocking issues gate `ready`; the rest are advisory. */
  readonly blocking: boolean;
  readonly tone: BadgeTone;
}

const ISSUE_MESSAGES: Readonly<Record<string, string>> = {
  no_available_provider: "No available provider",
  storage_over_quota: "Storage over quota",
  failed_jobs_present: "Failed jobs present",
};

const BLOCKING_ISSUES: ReadonlySet<string> = new Set([
  "no_available_provider",
  "storage_over_quota",
]);

/** Friendly, deterministically sorted issue rows; unknown codes are tolerated. */
export function workspaceHealthIssueRows(health?: WorkspaceHealth): WorkspaceHealthIssueRow[] {
  return [...(health?.issues ?? [])]
    .filter((code): code is string => typeof code === "string" && code.length > 0)
    .sort()
    .map((code) => {
      const blocking = BLOCKING_ISSUES.has(code);
      return {
        code,
        message: ISSUE_MESSAGES[code] ?? code.replaceAll("_", " "),
        hint: blocking ? "Blocks workspace readiness" : "Advisory — does not block readiness",
        blocking,
        tone: blocking ? "danger" : "warning",
      };
    });
}

export interface WorkspaceReadiness {
  readonly label: string;
  readonly tone: BadgeTone;
  readonly description: string;
}

/** Single readiness badge derived from the authoritative `ready` gate. */
export function workspaceReadiness(health?: WorkspaceHealth): WorkspaceReadiness {
  if (health?.ready === true) {
    return {
      label: "Ready",
      tone: "success",
      description: "Providers and storage are healthy. Advisory issues, if any, are listed below.",
    };
  }
  return {
    label: "Needs attention",
    tone: "warning",
    description: "A blocking issue is preventing the workspace from being ready.",
  };
}

/** True when the snapshot carries any entity activity or a reported issue. */
export function hasWorkspaceHealthData(health?: WorkspaceHealth): boolean {
  if (!health) return false;
  return (
    count(health.providers?.total) > 0 ||
    count(health.jobs?.total) > 0 ||
    count(health.extensions?.installed) > 0 ||
    count(health.storage?.used_bytes) > 0 ||
    (health.issues?.length ?? 0) > 0
  );
}

/** Compact relative "generated at" label for the snapshot footer. */
export function workspaceHealthGeneratedAtLabel(
  health?: WorkspaceHealth,
  now: number = Date.now(),
): string {
  return formatRelative(health?.generated_at ?? "", now);
}
