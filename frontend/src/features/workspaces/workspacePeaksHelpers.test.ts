import { describe, expect, it } from "vitest";
import type { WorkspaceDomain } from "../../lib/workspaceDomains";
import type { WorkspacePeakEntry, WorkspacePeaks } from "../../lib/workspacePeaks";
import { WORKSPACE_DOMAINS } from "../../lib/workspaceDomains";
import { formatRelative } from "../home/format";
import {
  buildWorkspacePeaksOptions,
  hasWorkspacePeaksData,
  WORKSPACE_PEAK_FILTERS,
  WORKSPACE_PEAK_LABELS,
  workspacePeaksCards,
  workspacePeaksCountLabel,
  workspacePeaksDayLabel,
  workspacePeaksDomainChipLabel,
  workspacePeaksEmptyDescription,
  workspacePeaksGeneratedAtLabel,
  workspacePeaksRows,
  workspacePeaksScopeChips,
  workspacePeaksSummary,
  workspacePeaksTopDomains,
} from "./workspacePeaksHelpers";

const NOW = "2026-11-25T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);

function peak(
  domain: WorkspaceDomain,
  peak_count: number,
  peak_day: string | null,
): WorkspacePeakEntry {
  return { domain, peak_count, peak_day };
}

function directory(overrides: Partial<WorkspacePeaks> = {}): WorkspacePeaks {
  return {
    peaks: [peak("asset", 12, "2026-11-24"), peak("job", 5, "2026-11-22"), peak("project", 1, "2026-11-20")],
    total_peak_records: 18,
    busiest_day: "2026-11-24",
    generated_at: NOW,
    ...overrides,
  };
}

describe("buildWorkspacePeaksOptions", () => {
  it("uses the unfiltered defaults", () => {
    expect(buildWorkspacePeaksOptions(undefined, undefined)).toEqual({});
  });

  it("passes a domain and a trimmed project scope through to the hook", () => {
    expect(
      buildWorkspacePeaksOptions("job", "  aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa  "),
    ).toEqual({ domain: "job", projectId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" });
  });

  it("omits a blank project scope", () => {
    expect(buildWorkspacePeaksOptions("asset", "   ")).toEqual({ domain: "asset" });
  });
});

describe("canonical vocabulary helpers", () => {
  it("labels every canonical domain exactly once", () => {
    expect(Object.keys(WORKSPACE_PEAK_LABELS).slice().sort()).toEqual(WORKSPACE_DOMAINS.slice().sort());
    expect(new Set(Object.values(WORKSPACE_PEAK_LABELS)).size).toBe(WORKSPACE_DOMAINS.length);
  });

  it("offers an all-peaks chip plus one chip per canonical domain", () => {
    expect(WORKSPACE_PEAK_FILTERS.length).toBe(WORKSPACE_DOMAINS.length + 1);
    expect(WORKSPACE_PEAK_FILTERS[0]).toBeUndefined();
    expect(WORKSPACE_PEAK_FILTERS.slice(1)).toEqual(WORKSPACE_DOMAINS);
  });

  it("labels the all-peaks chip and a concrete domain", () => {
    expect(workspacePeaksDomainChipLabel(undefined)).toBe("All domains");
    expect(workspacePeaksDomainChipLabel("conversation")).toBe("Conversations");
  });
});

describe("count and day formatting", () => {
  it("zero-fills invalid counts and separates thousands", () => {
    expect(workspacePeaksCountLabel(undefined)).toBe("0");
    expect(workspacePeaksCountLabel(-3)).toBe("0");
    expect(workspacePeaksCountLabel(1.5)).toBe("0");
    expect(workspacePeaksCountLabel(1234567)).toBe("1,234,567");
  });

  it("formats absolute UTC days and handles missing/invalid values", () => {
    expect(workspacePeaksDayLabel("2026-11-24")).toBe("Nov 24, 2026");
    expect(workspacePeaksDayLabel(null)).toBe("No activity");
    expect(workspacePeaksDayLabel(undefined)).toBe("No activity");
    expect(workspacePeaksDayLabel("not-a-date")).toBe("No activity");
  });
});

describe("workspacePeaksRows", () => {
  it("zero-fills all 23 canonical domains in order when data is missing", () => {
    const rows = workspacePeaksRows(undefined);
    expect(rows.map((row) => row.domain)).toEqual(WORKSPACE_DOMAINS);
    expect(rows.every((row) => row.peakCount === 0 && row.peakDay === null)).toBe(true);
    expect(rows.every((row) => !row.active && row.barWidth === "0%")).toBe(true);
  });

  it("maps populated entries and derives shares and pre-rounded bar widths", () => {
    const rows = workspacePeaksRows(directory());
    const asset = rows.find((row) => row.domain === "asset");
    const job = rows.find((row) => row.domain === "job");
    expect(asset).toMatchObject({
      label: "Assets",
      peakCount: 12,
      peakCountLabel: "12",
      peakDay: "2026-11-24",
      active: true,
      tone: "accent",
    });
    expect(job).toMatchObject({ peakCount: 5, tone: "info" });
    expect(asset?.peakShare).toBeCloseTo(12 / 18, 6);
    expect(asset?.barWidth).toBe("67%");
    expect(job?.barWidth).toBe("28%");
  });

  it("ignores unknown, malformed and duplicate entries without inflating buckets", () => {
    const dir = directory({
      peaks: [
        peak("asset", 12, "2026-11-24"),
        peak("asset", 999, "2026-11-25"),
        peak("bogus" as WorkspaceDomain, 50, "2026-11-25"),
        { domain: "job", peak_count: -4, peak_day: "nonsense" } as WorkspacePeakEntry,
        { domain: "tag", peak_count: 2 } as WorkspacePeakEntry,
      ],
    });
    const rows = workspacePeaksRows(dir);
    expect(rows.find((row) => row.domain === "asset")).toMatchObject({
      peakCount: 12,
      peakDay: "2026-11-24",
    });
    expect(rows.find((row) => row.domain === "job")).toMatchObject({
      peakCount: 0,
      peakDay: null,
      active: false,
    });
    expect(rows.find((row) => row.domain === "tag")).toMatchObject({
      peakCount: 2,
      active: true,
    });
    expect(rows.reduce((sum, row) => sum + row.peakCount, 0)).toBe(14);
  });

  it("marks a recency-only peak active with a zero count bar", () => {
    const rows = workspacePeaksRows(directory({ peaks: [{ domain: "tag", peak_count: 0, peak_day: "2026-11-25" }] }));
    const tag = rows.find((row) => row.domain === "tag");
    expect(tag).toMatchObject({ active: true, peakCount: 0, peakDayLabel: "Nov 25, 2026", barWidth: "0%" });
  });

  it("renders an empty directory safely with no division by zero", () => {
    const rows = workspacePeaksRows(directory({ peaks: [], total_peak_records: 0 }));
    expect(rows.every((row) => row.peakShare === 0 && row.barWidth === "0%")).toBe(true);
  });
});

describe("workspacePeaksTopDomains", () => {
  it("returns active domains only, busiest first, ties broken by day then domain id", () => {
    const rows = workspacePeaksTopDomains(
      directory({
        peaks: [
          peak("user", 5, "2026-11-01"),
          peak("asset", 5, "2026-11-09"),
          peak("job", 0, "2026-11-02"),
          peak("tag", 1, "2026-11-03"),
        ],
      }),
    );
    expect(rows.map((row) => row.domain)).toEqual(["asset", "user", "tag", "job"]);
  });

  it("is empty for a missing payload", () => {
    expect(workspacePeaksTopDomains(undefined)).toEqual([]);
  });
});

describe("workspacePeaksCards", () => {
  it("derives four render-ready summary cards", () => {
    const cards = workspacePeaksCards(directory());
    expect(cards.map((card) => card.key)).toEqual(["records", "active", "busiest", "top"]);
    expect(cards[0]).toMatchObject({ label: "Peak records", value: "18" });
    expect(cards[1]?.value).toBe(`3 / ${WORKSPACE_DOMAINS.length}`);
    expect(cards[2]).toMatchObject({ label: "Busiest day", value: "Nov 24, 2026" });
    expect(cards[3]).toMatchObject({ label: "Top domain", value: "Assets" });
    expect(cards[3]?.hint).toContain("12 records");
  });

  it("is render-safe with no data", () => {
    const cards = workspacePeaksCards(undefined);
    expect(cards[0]?.value).toBe("0");
    expect(cards[1]?.value).toBe(`0 / ${WORKSPACE_DOMAINS.length}`);
    expect(cards[2]?.value).toBe("No activity");
    expect(cards[3]?.value).toBe("—");
    expect(cards[3]?.hint).toBe("No peak data yet");
  });
});

describe("presence, summary and empty copy", () => {
  it("detects populated, empty and missing directories", () => {
    expect(hasWorkspacePeaksData(directory())).toBe(true);
    expect(
      hasWorkspacePeaksData(directory({ peaks: [], total_peak_records: 0, busiest_day: null })),
    ).toBe(false);
    expect(hasWorkspacePeaksData(undefined)).toBe(false);
    expect(hasWorkspacePeaksData(directory({ total_peak_records: 0, busiest_day: null }))).toBe(true);
  });

  it("summarizes the visible scope and authoritative peak total", () => {
    expect(workspacePeaksSummary(directory(), "job", true)).toBe("18 peak records · Jobs · one project");
    expect(workspacePeaksSummary(undefined, undefined, false)).toBe(
      "0 peak records · All domains · all projects",
    );
  });

  it("describes the empty state for domain and project scopes", () => {
    expect(workspacePeaksEmptyDescription("asset", true)).toContain("in this project");
    expect(workspacePeaksEmptyDescription(undefined, false)).toContain("across the workspace");
    expect(workspacePeaksEmptyDescription("asset", false)).toContain("assets domain");
  });
});

describe("workspacePeaksGeneratedAtLabel", () => {
  it("formats a timestamp relative to the supplied clock", () => {
    expect(workspacePeaksGeneratedAtLabel(directory({ generated_at: NOW }), NOW_MS)).toBe(
      formatRelative(NOW, NOW_MS),
    );
  });

  it("returns an empty string when no timestamp is present", () => {
    expect(workspacePeaksGeneratedAtLabel(undefined)).toBe("");
    expect(workspacePeaksGeneratedAtLabel(directory({ generated_at: undefined as never }))).toBe("");
  });
});

describe("workspacePeaksScopeChips", () => {
  it("offers an all-projects chip plus deduplicated project chips with name fallbacks", () => {
    const chips = workspacePeaksScopeChips([
      { id: "a", name: " Alpha " } as never,
      { id: "a", name: "Duplicate" } as never,
      { id: "b", name: "   " } as never,
      { id: "" } as never,
    ]);
    expect(chips).toEqual([
      { key: "all", label: "All projects", projectId: undefined },
      { key: "a", label: "Alpha", projectId: "a" },
      { key: "b", label: "b", projectId: "b" },
    ]);
  });

  it("is safe with a missing project list", () => {
    expect(workspacePeaksScopeChips(undefined)).toEqual([
      { key: "all", label: "All projects", projectId: undefined },
    ]);
  });
});
