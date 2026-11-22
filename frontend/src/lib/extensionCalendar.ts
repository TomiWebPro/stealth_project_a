/**
 * Authoritative extension-installation calendar derivation + query helpers (C442
 * follow-up).
 *
 * The backend (`ExtensionCalendarRepository`) keeps no second index: it reuses the
 * very same installation projection as `/extensions/feed` with an effectively
 * unlimited limit, then buckets each extension by the UTC calendar day of its
 * `installed_at`. `lib/extensionCalendar` reproduces that derivation by building
 * the feed through `lib/extensionFeed`, so the feed, the extension stats snapshot
 * and this daily view can never drift in mock mode either and the parity guard can
 * drive both transports over the very same seeds.
 *
 * Each day carries a zero-filled per-type breakdown reusing the canonical
 * `ExtensionTypeCount` contract from `/extensions/stats`. Only days with
 * installations are emitted, ordered newest-first by ISO date for a deterministic
 * cross-adapter page; `total` (active days), `total_extensions` and `by_type`
 * describe the whole filtered scope before the `limit` page. Optional `type`/
 * `status` scopes narrow the same derivation.
 */

import { ApiError } from "../api/client";
import { deriveExtensionFeed } from "./extensionFeed";
import type { ExtensionFeedOptions } from "./extensionFeed";
import { EXTENSION_STATUSES, EXTENSION_TYPES } from "./extensionStats";
import type {
  Extension,
  ExtensionCalendar,
  ExtensionCalendarDay,
  ExtensionStatus,
  ExtensionType,
  ExtensionTypeCount,
} from "./types";

export type { ExtensionCalendar, ExtensionCalendarDay };

/** Optional filters/page bound mirrored from the authoritative `/extensions/calendar` endpoint. */
export interface ExtensionCalendarOptions {
  readonly type?: ExtensionType;
  readonly status?: ExtensionStatus;
  readonly limit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative extension store. */
export interface ExtensionCalendarSeeds {
  readonly extensions: readonly Extension[];
  /** Injected clock value (`generated_at`); fixed in mock tests for determinism. */
  readonly now: string;
}

export const DEFAULT_CALENDAR_LIMIT = 30;
export const MAX_CALENDAR_LIMIT = 365;
// The feed caps its page at the HTTP layer; the repository has no cap, so an
// effectively unlimited limit yields every derived extension (mirrors backend
// `_ALL_EXTENSIONS`).
const ALL_EXTENSIONS = 1_000_000_000;

/**
 * Mirror the router's validation so mock and live fail identically with the
 * shared normalized error envelope: an unknown `type`, an unknown `status` or a
 * `limit` outside 1..365 is rejected with a 422.
 */
export function validateExtensionCalendarArgs(options: ExtensionCalendarOptions = {}): void {
  if (options.type !== undefined && !EXTENSION_TYPES.includes(options.type)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid extension type.",
      details: [
        { field: "type", message: "type must be one of capability, ui, provider, runtime, bundle" },
      ],
    });
  }
  if (options.status !== undefined && !EXTENSION_STATUSES.includes(options.status)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid extension status.",
      details: [
        {
          field: "status",
          message: "status must be one of installed, enabled, disabled, update_available",
        },
      ],
    });
  }
  if (
    options.limit !== undefined &&
    (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_CALENDAR_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Extension calendar limit must be between 1 and 365.",
      details: [{ field: "limit", message: "limit must be between 1 and 365" }],
    });
  }
}

/**
 * Derive the daily extension-installation calendar exactly as the backend
 * repository does: build the newest-first installation feed over the authoritative
 * extension store (unlimited so the breakdowns cover every installation),
 * zero-fill `by_type` over the canonical type order for the whole scope, group
 * installations by their own UTC calendar day with a zero-filled per-type
 * breakdown per day, emit only active days ordered newest-first by ISO date, and
 * take the newest installation's `installed_at` as the recency signal. `total`
 * counts distinct active days and `total_extensions` the installations, both
 * before the `limit` page; counts and recency are never bounded by the page.
 */
export function deriveExtensionCalendar(
  seeds: ExtensionCalendarSeeds,
  options: ExtensionCalendarOptions = {},
): ExtensionCalendar {
  const { limit = DEFAULT_CALENDAR_LIMIT } = options;
  const feedOptions: ExtensionFeedOptions = {
    ...(options.type ? { type: options.type } : {}),
    ...(options.status ? { status: options.status } : {}),
    limit: ALL_EXTENSIONS,
  };
  const feed = deriveExtensionFeed(seeds.extensions, seeds.now, feedOptions);
  const items = feed.items ?? [];

  const overallTypes = new Map<string, number>();
  for (const item of items) {
    overallTypes.set(item.type, (overallTypes.get(item.type) ?? 0) + 1);
  }
  const byType: ExtensionTypeCount[] = EXTENSION_TYPES.map((type) => ({
    type,
    count: overallTypes.get(type) ?? 0,
  }));

  const grouped = new Map<string, Map<string, number>>();
  for (const item of items) {
    // `installed_at` is an ISO-8601 UTC string; its first ten characters are the
    // UTC calendar day, mirroring the backend's `.date().isoformat()`.
    const day = item.installed_at.slice(0, 10);
    let dayTypes = grouped.get(day);
    if (dayTypes === undefined) {
      dayTypes = new Map<string, number>();
      grouped.set(day, dayTypes);
    }
    dayTypes.set(item.type, (dayTypes.get(item.type) ?? 0) + 1);
  }

  const days: ExtensionCalendarDay[] = [...grouped.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, dayTypes]) => ({
      date,
      count: [...dayTypes.values()].reduce((sum, n) => sum + n, 0),
      by_type: EXTENSION_TYPES.map((type) => ({ type, count: dayTypes.get(type) ?? 0 })),
    }));

  // The feed orders items newest-first by (installed_at, extension_id), so the
  // first item is already the deterministic newest-installation recency signal.
  const newestAt = items[0]?.installed_at ?? null;

  return {
    days: days.slice(0, limit),
    total: days.length,
    total_extensions: feed.total,
    by_type: byType,
    newest_extension_at: newestAt,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/extensions/calendar` request. */
export function extensionCalendarQueryParams(
  options: ExtensionCalendarOptions = {},
): Record<string, string | number | undefined> {
  return { type: options.type, status: options.status, limit: options.limit };
}
