import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import {
  DEFAULT_CALENDAR_LIMIT,
  MAX_CALENDAR_LIMIT,
  deriveExtensionCalendar,
  extensionCalendarQueryParams,
  validateExtensionCalendarArgs,
} from "./extensionCalendar";
import type { Extension, ExtensionType } from "./types";

const NOW = "2026-03-18T10:30:00.000Z";

function extension(
  id: string,
  type: ExtensionType,
  status: Extension["status"],
  installedAt: string,
): Extension {
  return {
    manifest: {
      id,
      name: id,
      version: "1.0.0",
      publisher: "Studio Core",
      type,
      requirements: { app_versions: ">=0.1.0" },
    },
    status,
    installed_at: installedAt,
  };
}

const EXTENSIONS: readonly Extension[] = [
  extension("prov", "provider", "enabled", "2026-03-01T08:12:00.000Z"),
  extension("cap-a", "capability", "installed", "2026-03-17T09:00:00.000Z"),
  extension("cap-b", "capability", "disabled", "2026-03-17T15:30:00.000Z"),
  extension("ui", "ui", "enabled", "2026-03-18T06:00:00.000Z"),
  // No recorded install time — skipped by the feed, so it contributes nothing.
  extension("runtime", "runtime", "enabled", ""),
];

const seeds = { extensions: EXTENSIONS, now: NOW };

describe("deriveExtensionCalendar", () => {
  it("returns a zero-filled calendar for an empty extension store", () => {
    expect(deriveExtensionCalendar({ extensions: [], now: NOW })).toEqual({
      days: [],
      total: 0,
      total_extensions: 0,
      by_type: [
        { type: "capability", count: 0 },
        { type: "ui", count: 0 },
        { type: "provider", count: 0 },
        { type: "runtime", count: 0 },
        { type: "bundle", count: 0 },
      ],
      newest_extension_at: null,
      generated_at: NOW,
    });
  });

  it("buckets installations by UTC day with zero-filled per-day/whole-scope type breakdowns", () => {
    const calendar = deriveExtensionCalendar(seeds);
    expect(calendar.generated_at).toBe(NOW);
    expect(calendar.total_extensions).toBe(4);
    expect(calendar.total).toBe(3);
    expect((calendar.days ?? []).map((day) => day.date)).toEqual([
      "2026-03-18",
      "2026-03-17",
      "2026-03-01",
    ]);
    expect((calendar.days ?? []).map((day) => day.count)).toEqual([1, 2, 1]);
    for (const day of calendar.days ?? []) {
      expect(day.by_type ?? []).toHaveLength(5);
      expect((day.by_type ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(day.count);
    }
    expect(calendar.by_type?.reduce((sum, bucket) => sum + bucket.count, 0)).toBe(
      calendar.total_extensions,
    );
    expect(calendar.newest_extension_at).toBe("2026-03-18T06:00:00.000Z");
  });

  it("narrows the calendar by type/status", () => {
    const typed = deriveExtensionCalendar(seeds, { type: "capability" });
    expect(typed.total_extensions).toBe(2);
    expect(typed.total).toBe(1);
    expect(typed.by_type?.find((bucket) => bucket.type === "capability")?.count).toBe(2);

    const filtered = deriveExtensionCalendar(seeds, { status: "enabled" });
    expect(filtered.total_extensions).toBe(2);
    expect(filtered.by_type?.find((bucket) => bucket.type === "provider")?.count).toBe(1);
  });

  it("bounds only the day page while whole-scope totals stay intact", () => {
    const limited = deriveExtensionCalendar(seeds, { limit: 1 });
    expect(limited.days ?? []).toHaveLength(1);
    expect(limited.days?.[0]?.date).toBe("2026-03-18");
    expect(limited.total).toBe(3);
    expect(limited.total_extensions).toBe(4);
    expect(limited.by_type?.reduce((sum, bucket) => sum + bucket.count, 0)).toBe(4);
  });
});

describe("validateExtensionCalendarArgs", () => {
  it("accepts no options and well-formed scopes", () => {
    expect(() => validateExtensionCalendarArgs()).not.toThrow();
    expect(() =>
      validateExtensionCalendarArgs({ type: "ui", status: "enabled", limit: MAX_CALENDAR_LIMIT }),
    ).not.toThrow();
    expect(DEFAULT_CALENDAR_LIMIT).toBe(30);
    expect(MAX_CALENDAR_LIMIT).toBe(365);
  });

  it.each([
    { type: "mystery" as never },
    { status: "superuser" as never },
    { limit: 0 },
    { limit: 366 },
    { limit: 1.5 },
  ])("rejects invalid options %o with a normalized 422", (options) => {
    expect(() => validateExtensionCalendarArgs(options)).toThrowError(ApiError);
    try {
      validateExtensionCalendarArgs(options);
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
    }
  });
});

describe("extensionCalendarQueryParams", () => {
  it("maps options onto the live request query string", () => {
    expect(extensionCalendarQueryParams()).toEqual({
      type: undefined,
      status: undefined,
      limit: undefined,
    });
    expect(extensionCalendarQueryParams({ type: "ui", status: "disabled", limit: 7 })).toEqual({
      type: "ui",
      status: "disabled",
      limit: 7,
    });
  });
});
