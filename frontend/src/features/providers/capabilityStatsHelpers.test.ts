import { describe, expect, it } from "vitest";
import type { CapabilityStats } from "../../lib/types";
import {
  capabilityAdvertisementCoverage,
  capabilityLocationRows,
  capabilitySchemaCoverage,
  capabilityStatsCards,
  capabilityStatsGeneratedAtLabel,
  capabilityStatusRows,
  hasCapabilityStatsData,
} from "./capabilityStatsHelpers";

const populated: CapabilityStats = {
  total: 8,
  in_catalog: 6,
  provider_only: 2,
  advertised: 5,
  unadvertised: 3,
  schema_aligned: 4,
  schema_drifted: 1,
  by_status: [
    { status: "available", count: 7 },
    { status: "degraded", count: 2 },
    { status: "unavailable", count: 1 },
  ],
  by_location: [
    { location: "local", count: 4 },
    { location: "studio", count: 2 },
    { location: "cloud", count: 4 },
  ],
  generated_at: "2026-01-01T00:00:00Z",
};

const empty: CapabilityStats = {
  total: 0,
  in_catalog: 0,
  provider_only: 0,
  advertised: 0,
  unadvertised: 0,
  schema_aligned: 0,
  schema_drifted: 0,
  by_status: [],
  by_location: [],
  generated_at: "2026-01-01T00:00:00Z",
};

describe("capabilityStatsCards", () => {
  it("is zero-filled and render-safe without a snapshot", () => {
    const cards = capabilityStatsCards(undefined);
    expect(cards.map((card) => card.key)).toEqual([
      "total",
      "in_catalog",
      "provider_only",
      "advertised",
    ]);
    expect(cards.map((card) => card.value)).toEqual(["0", "0", "0", "0"]);
  });

  it("derives the four authoritative partition counters", () => {
    expect(capabilityStatsCards(populated).map((card) => card.value)).toEqual([
      "8",
      "6",
      "2",
      "5",
    ]);
  });

  it("tolerates malformed numeric values", () => {
    const cards = capabilityStatsCards({ ...populated, total: Number.NaN, advertised: -3 });
    expect(cards[0]?.value).toBe("0");
    expect(cards[3]?.value).toBe("0");
  });
});

describe("capability coverage bars", () => {
  it("derives schema-match coverage from aligned vs drifted catalog capabilities", () => {
    expect(capabilitySchemaCoverage(populated)).toMatchObject({
      matched: 4,
      total: 5,
      other: 1,
      percent: 80,
      fraction: 4 / 5,
    });
  });

  it("derives advertisement coverage from advertised vs unadvertised capabilities", () => {
    expect(capabilityAdvertisementCoverage(populated)).toMatchObject({
      matched: 5,
      total: 8,
      other: 3,
      fraction: 5 / 8,
    });
  });

  it("is zero-filled with no data or a fully unadvertised catalog", () => {
    for (const coverage of [
      capabilitySchemaCoverage(),
      capabilitySchemaCoverage(empty),
      capabilitySchemaCoverage({ ...populated, schema_aligned: 0, schema_drifted: 0 }),
      capabilityAdvertisementCoverage(),
      capabilityAdvertisementCoverage(empty),
    ]) {
      expect(coverage.total).toBe(0);
      expect(coverage.fraction).toBe(0);
      expect(coverage.percent).toBe(0);
    }
  });

  it("tolerates malformed counters", () => {
    expect(
      capabilitySchemaCoverage({ ...populated, schema_aligned: Number.NaN, schema_drifted: -2 }),
    ).toMatchObject({ matched: 0, other: 0, total: 0, fraction: 0 });
  });
});

describe("capabilityStatusRows", () => {
  it("zero-fills every health status when the snapshot is absent or empty", () => {
    expect(capabilityStatusRows().map((row) => [row.key, row.count, row.percent])).toEqual([
      ["available", 0, 0],
      ["degraded", 0, 0],
      ["unavailable", 0, 0],
    ]);
    expect(capabilityStatusRows(empty).every((row) => row.fraction === 0)).toBe(true);
  });

  it("merges advertisement counts into the canonical order with shares and tones", () => {
    const rows = capabilityStatusRows(populated);
    expect(rows.map((row) => row.key)).toEqual(["available", "degraded", "unavailable"]);
    expect(rows[0]).toMatchObject({ count: 7, percent: 70, fraction: 0.7, tone: "success" });
    expect(rows[1]).toMatchObject({ count: 2, tone: "warning" });
    expect(rows[2]).toMatchObject({ count: 1, tone: "danger" });
  });

  it("ignores unknown or malformed status entries", () => {
    const rows = capabilityStatusRows({
      ...populated,
      by_status: [
        { status: "mystery" as never, count: 9 },
        { status: "available", count: Number.NaN },
      ],
    });
    expect(rows[0]?.count).toBe(0);
    expect(rows.every((row) => row.fraction === 0)).toBe(true);
  });
});

describe("capabilityLocationRows", () => {
  it("zero-fills every runtime location", () => {
    expect(capabilityLocationRows().map((row) => [row.key, row.count])).toEqual([
      ["local", 0],
      ["studio", 0],
      ["cloud", 0],
    ]);
    expect(capabilityLocationRows(empty).every((row) => row.percent === 0)).toBe(true);
  });

  it("merges counts in canonical order with human labels, shares and tones", () => {
    const rows = capabilityLocationRows(populated);
    expect(rows.map((row) => [row.key, row.label, row.count])).toEqual([
      ["local", "Local", 4],
      ["studio", "Studio", 2],
      ["cloud", "Cloud", 4],
    ]);
    expect(rows[0]).toMatchObject({ percent: 40, fraction: 0.4, tone: "accent" });
    expect(rows[2]).toMatchObject({ percent: 40, tone: "neutral" });
  });
});

describe("hasCapabilityStatsData / generatedAt", () => {
  it("detects empty snapshots and absent data", () => {
    expect(hasCapabilityStatsData()).toBe(false);
    expect(hasCapabilityStatsData(empty)).toBe(false);
    expect(hasCapabilityStatsData(populated)).toBe(true);
    expect(hasCapabilityStatsData({ ...empty, by_status: populated.by_status })).toBe(true);
    expect(hasCapabilityStatsData({ ...empty, by_location: populated.by_location })).toBe(true);
  });

  it("formats a compact relative generated-at label", () => {
    const now = Date.parse("2026-01-01T00:10:05Z");
    expect(capabilityStatsGeneratedAtLabel(populated, now)).toBe("10 minutes ago");
    expect(
      capabilityStatsGeneratedAtLabel({ ...populated, generated_at: "2026-01-01T00:09:45Z" }, now),
    ).toBe("20 seconds ago");
    expect(capabilityStatsGeneratedAtLabel({ ...populated, generated_at: "not-a-date" }, now)).toBe(
      "not-a-date",
    );
    expect(capabilityStatsGeneratedAtLabel(undefined)).toBe("");
  });
});
