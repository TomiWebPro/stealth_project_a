import { describe, expect, it } from "vitest";
import type { Timeline, TimelineEntry, TimelineKind } from "../../lib/types";
import {
  TIMELINE_KIND_FILTERS,
  buildTimelineOptions,
  timelineEmptyDescription,
  timelineGeneratedAtLabel,
  timelineKindBreakdown,
  timelineNavigation,
  timelineRows,
  timelineSummary,
} from "./timelineHelpers";

const NOW = Date.parse("2026-11-21T12:00:00Z");
const ago = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString();

function entry(overrides: Partial<TimelineEntry> = {}): TimelineEntry {
  return {
    kind: "job",
    id: "job-1",
    project_id: "p1",
    occurred_at: ago(5),
    label: "text-to-image",
    detail: "attempt 1",
    tone: "accent",
    ...overrides,
  };
}

function stream(items: readonly TimelineEntry[], overrides: Partial<Timeline> = {}): Timeline {
  return { items: [...items], total: items.length, generated_at: ago(1), ...overrides };
}

describe("unified timeline display helpers (C365/C367/C368 follow-up)", () => {
  it("treats a missing or empty stream as no rows", () => {
    expect(timelineRows(undefined, NOW)).toEqual([]);
    expect(timelineRows(stream([]), NOW)).toEqual([]);
    expect(timelineRows({ total: 3, generated_at: ago(1) }, NOW)).toEqual([]);
  });

  it("maps canonical entries to render-ready rows without reordering them", () => {
    const rows = timelineRows(
      stream([
        entry(),
        entry({
          kind: "asset",
          id: "asset-1",
          label: "Hero frame",
          detail: "image · v2",
          tone: "success",
          occurred_at: ago(2),
        }),
      ]),
      NOW,
    );
    expect(rows.map((row) => row.key)).toEqual(["job:job-1", "asset:asset-1"]);
    expect(rows.map((row) => row.tone)).toEqual(["accent", "success"]);
    expect(rows.map((row) => row.kindLabel)).toEqual(["Job", "Asset"]);
    expect(rows[0]).toMatchObject({
      entityId: "job-1",
      projectId: "p1",
      label: "text-to-image",
      detail: "attempt 1",
      relativeTime: "5 minutes ago",
    });
  });

  it("falls back to safe values for missing detail, project and unknown kind/tone", () => {
    const [row] = timelineRows(
      stream([
        entry({
          kind: "mystery" as TimelineKind,
          tone: "mystery" as TimelineEntry["tone"],
          project_id: null,
          detail: null,
        }),
      ]),
      NOW,
    );
    expect(row).toMatchObject({
      kindLabel: "Event",
      tone: "neutral",
      projectId: "",
      detail: "—",
    });
  });

  it("summarizes empty, single and multiple entries and honours the untruncated total", () => {
    expect(timelineSummary([])).toBe("No timeline entries");
    expect(timelineSummary(timelineRows(stream([entry()]), NOW))).toContain(
      "1 entry · latest: text-to-image",
    );
    expect(
      timelineSummary(timelineRows(stream([entry(), entry({ id: "job-2" })]), NOW)),
    ).toContain("2 entries");
    expect(timelineSummary(timelineRows(stream([entry()], { total: 17 }), NOW), 17)).toContain(
      "17 entries",
    );
  });

  it("keeps the backend's zero-filled per-kind breakdown order and labels", () => {
    const byKind = [
      { kind: "project" as const, count: 0 },
      { kind: "job" as const, count: 2 },
    ];
    expect(timelineKindBreakdown(stream([], { by_kind: byKind }))).toEqual([
      { kind: "project", label: "Project", count: 0 },
      { kind: "job", label: "Job", count: 2 },
    ]);
    expect(timelineKindBreakdown(undefined)).toEqual([]);
    expect(timelineKindBreakdown(stream([]))).toEqual([]);
  });

  it("formats the generated-at footer and tolerates a missing stream", () => {
    expect(timelineGeneratedAtLabel(stream([]), NOW)).toBe("1 minute ago");
    expect(timelineGeneratedAtLabel(undefined, NOW)).toBe("");
  });

  it("derives scope- and filter-aware empty copy", () => {
    expect(timelineEmptyDescription(false, "all")).toContain("across the workspace");
    expect(timelineEmptyDescription(true, "all")).toContain("in this project");
    expect(timelineEmptyDescription(false, "comment")).toContain("No comment entries");
  });

  it("offers an all-filter plus one chip per canonical kind", () => {
    expect(TIMELINE_KIND_FILTERS.map((filter) => filter.value)).toEqual([
      "all",
      "project",
      "asset",
      "job",
      "conversation",
      "message",
      "comment",
      "upload",
    ]);
  });

  it("builds hook options from the scope, kind filter and page size", () => {
    expect(buildTimelineOptions(undefined, "all", 25)).toEqual({ limit: 25 });
    expect(buildTimelineOptions("p1", "all", 10)).toEqual({ projectId: "p1", limit: 10 });
    expect(buildTimelineOptions("p1", "job", 50)).toEqual({
      projectId: "p1",
      kind: "job",
      limit: 50,
    });
  });

  it("deep-links dedicated entity kinds and scopes assets to their project", () => {
    const navigate = (overrides: Partial<TimelineEntry>) =>
      timelineNavigation(timelineRows(stream([entry(overrides)]), NOW)[0]!);
    expect(navigate({ kind: "project", id: "p1" })).toEqual({
      route: "projects",
      params: { projectId: "p1" },
    });
    expect(navigate({ kind: "asset", id: "a1", project_id: "p1" })).toEqual({
      route: "assets",
      params: { assetId: "a1" },
      assetsProjectId: "p1",
    });
    expect(navigate({ kind: "conversation", id: "c1", project_id: "p1" })).toEqual({
      route: "chat",
      params: { conversationId: "c1" },
    });
  });

  it("resolves kinds without a detail route to their project or a fallback screen", () => {
    const navigate = (overrides: Partial<TimelineEntry>) =>
      timelineNavigation(timelineRows(stream([entry(overrides)]), NOW)[0]!);
    expect(navigate({ kind: "job", id: "j1", project_id: "p1" })).toEqual({
      route: "projects",
      params: { projectId: "p1" },
    });
    expect(navigate({ kind: "message", id: "m1", project_id: null })).toEqual({ route: "chat" });
    expect(navigate({ kind: "comment", id: "cm1", project_id: null })).toEqual({
      route: "projects",
    });
    expect(navigate({ kind: "upload", id: "u1", project_id: null })).toEqual({ route: "home" });
  });
});
