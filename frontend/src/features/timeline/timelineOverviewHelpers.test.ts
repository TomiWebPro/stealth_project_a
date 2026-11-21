import { describe, expect, it } from "vitest";
import type { Timeline, TimelineEntry, TimelineOverview } from "../../lib/types";
import {
  DEFAULT_TIMELINE_OVERVIEW_RECENT_LIMIT,
  TIMELINE_OVERVIEW_LIMITS,
  TIMELINE_OVERVIEW_PICKER_LIMIT,
  buildTimelineOverviewOptions,
  buildTimelinePickerOptions,
  hasTimelineOverviewData,
  timelineOverviewActiveOption,
  timelineOverviewEmptyDescription,
  timelineOverviewGeneratedAtLabel,
  timelineOverviewIdentity,
  timelineOverviewKindLabel,
  timelineOverviewKindRows,
  timelineOverviewKindTone,
  timelineOverviewPickerOptions,
  timelineOverviewProjectEntries,
  timelineOverviewProjectKinds,
  timelineOverviewRecentEntries,
  timelineOverviewRelativeLabel,
  timelineOverviewStatRows,
  timelineOverviewSummaryLabel,
  timelineOverviewTone,
  timelineOverviewWorkspaceEntries,
} from "./timelineOverviewHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");
const PROJECT_ID = "11111111-1111-4111-8111-111111111111";
const ENTRY_KEY = `asset:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa`;
const SIBLING_KEY = `job:bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb`;

function entry(overrides: Partial<TimelineEntry> = {}): TimelineEntry {
  return {
    kind: "asset",
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    project_id: PROJECT_ID,
    occurred_at: "2026-01-01T00:59:00Z",
    label: "Added hero character",
    detail: "Registered in Assets/Char",
    tone: "success",
    ...overrides,
  };
}

function overview(overrides: Partial<TimelineOverview> = {}): TimelineOverview {
  return {
    entry_key: ENTRY_KEY,
    kind: "asset",
    entry_id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    project_id: PROJECT_ID,
    project_name: "A Short Film",
    occurred_at: "2026-01-01T00:59:00Z",
    label: "Added hero character",
    detail: "Registered in Assets/Char",
    tone: "success",
    counts: {
      project_entries: 4,
      project_kinds: 3,
      workspace_entries: 40,
      by_kind: [
        { kind: "asset", count: 2 },
        { kind: "job", count: 1 },
        { kind: "comment", count: 1 },
      ],
    },
    recent_entries: [
      entry(),
      entry({
        kind: "job",
        id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
        occurred_at: "2026-01-01T00:58:00Z",
        label: "Rendered shot s01",
        tone: "warning",
      }),
    ],
    generated_at: "2026-01-01T00:59:30Z",
    ...overrides,
  };
}

function feed(): Timeline {
  return {
    items: [entry(), entry({ kind: "job", id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", label: "Rendered shot s01" })],
    total: 2,
    by_kind: [
      { kind: "asset", count: 1 },
      { kind: "job", count: 1 },
    ],
    generated_at: "2026-01-01T01:00:00Z",
  };
}

describe("timeline overview options and constants", () => {
  it("builds the bounded sibling options with the default and explicit limits", () => {
    expect(buildTimelineOverviewOptions()).toEqual({
      recentLimit: DEFAULT_TIMELINE_OVERVIEW_RECENT_LIMIT,
    });
    expect(buildTimelineOverviewOptions(25)).toEqual({ recentLimit: 25 });
  });

  it("builds picker options scoped or workspace-wide", () => {
    expect(buildTimelinePickerOptions()).toEqual({ limit: TIMELINE_OVERVIEW_PICKER_LIMIT });
    expect(buildTimelinePickerOptions(PROJECT_ID)).toEqual({
      limit: TIMELINE_OVERVIEW_PICKER_LIMIT,
      projectId: PROJECT_ID,
    });
  });

  it("exposes stable page-size chips including the default", () => {
    expect(TIMELINE_OVERVIEW_LIMITS).toEqual([5, 10, 25]);
    expect(TIMELINE_OVERVIEW_LIMITS).toContain(DEFAULT_TIMELINE_OVERVIEW_RECENT_LIMIT);
  });
});

describe("timeline overview labels and tones", () => {
  it("formats relative labels and tolerates absent timestamps", () => {
    expect(timelineOverviewRelativeLabel("2026-01-01T00:59:00Z", NOW)).not.toBe("");
    expect(timelineOverviewRelativeLabel(null, NOW)).toBe("");
    expect(timelineOverviewRelativeLabel(undefined, NOW)).toBe("");
  });

  it("derives the generated-at footer label", () => {
    expect(timelineOverviewGeneratedAtLabel(overview(), NOW)).not.toBe("");
    expect(timelineOverviewGeneratedAtLabel(undefined, NOW)).toBe("");
  });

  it("maps canonical kinds to labels and tones with safe fallbacks", () => {
    expect(timelineOverviewKindLabel("asset")).toBe("Asset");
    expect(timelineOverviewKindLabel("comment")).toBe("Comment");
    expect(timelineOverviewKindLabel(null)).toBe("Event");
    expect(timelineOverviewKindLabel("unknown" as "asset")).toBe("Event");
    expect(timelineOverviewKindTone("job")).toBe("warning");
    expect(timelineOverviewKindTone(null)).toBe("neutral");
  });

  it("maps the coarse semantic tone to a badge tone with a safe fallback", () => {
    expect(timelineOverviewTone("success")).toBe("success");
    expect(timelineOverviewTone("danger")).toBe("danger");
    expect(timelineOverviewTone(null)).toBe("neutral");
    expect(timelineOverviewTone("unknown" as "neutral")).toBe("neutral");
  });
});

describe("timeline overview counts and identity", () => {
  it("zero-fills counts for a missing snapshot", () => {
    expect(timelineOverviewProjectEntries(undefined)).toBe(0);
    expect(timelineOverviewProjectKinds(undefined)).toBe(0);
    expect(timelineOverviewWorkspaceEntries(undefined)).toBe(0);
  });

  it("derives the header identity from the snapshot", () => {
    const identity = timelineOverviewIdentity(overview(), NOW);
    expect(identity.kindLabel).toBe("Asset");
    expect(identity.kindTone).toBe("info");
    expect(identity.tone).toBe("success");
    expect(identity.label).toBe("Added hero character");
    expect(identity.detail).toBe("Registered in Assets/Char");
    expect(identity.projectLabel).toBe("A Short Film");
    expect(identity.relativeTime).not.toBe("");
  });

  it("returns render-safe identity for a missing snapshot", () => {
    const identity = timelineOverviewIdentity(undefined, NOW);
    expect(identity.kindLabel).toBe("Event");
    expect(identity.label).toBe("—");
    expect(identity.detail).toBe("");
    expect(identity.projectLabel).toBe("");
  });
});

describe("timeline overview stat rows and kind distribution", () => {
  it("builds four zero-filled headline cards for a missing snapshot", () => {
    const rows = timelineOverviewStatRows(undefined);
    expect(rows.map((row) => row.key)).toEqual([
      "project-entries",
      "active-kinds",
      "workspace-entries",
      "page",
    ]);
    expect(rows.every((row) => row.value === "0")).toBe(true);
  });

  it("uses authoritative counts and the bounded page length in the cards", () => {
    const rows = timelineOverviewStatRows(overview());
    expect(rows[0]?.value).toBe("4");
    expect(rows[1]?.value).toBe("3");
    expect(rows[2]?.value).toBe("40");
    expect(rows[3]?.value).toBe("2");
  });

  it("reuses the canonical zero-filled per-kind projection", () => {
    const rows = timelineOverviewKindRows(overview());
    expect(rows.map((row) => row.kind)).toEqual([
      "project",
      "asset",
      "job",
      "conversation",
      "message",
      "comment",
      "upload",
    ]);
    const asset = rows.find((row) => row.kind === "asset");
    const job = rows.find((row) => row.kind === "job");
    expect(asset?.count).toBe(2);
    expect(asset?.tone).toBe("info");
    expect(job?.count).toBe(1);
    expect(rows.find((row) => row.kind === "project")?.count).toBe(0);
  });

  it("returns zero-filled kind rows for a missing snapshot", () => {
    expect(timelineOverviewKindRows(undefined).every((row) => row.count === 0)).toBe(true);
  });
});

describe("timeline overview sibling rows", () => {
  it("maps the newest-first sibling page and highlights the viewed entry", () => {
    const rows = timelineOverviewRecentEntries(overview(), NOW);
    expect(rows).toHaveLength(2);
    expect(rows[0]?.key).toBe(ENTRY_KEY);
    expect(rows[0]?.isCurrent).toBe(true);
    expect(rows[1]?.key).toBe(SIBLING_KEY);
    expect(rows[1]?.isCurrent).toBe(false);
    expect(rows[1]?.kindLabel).toBe("Job");
    expect(rows[1]?.tone).toBe("warning");
    expect(rows[0]?.projectLabel).toBe("A Short Film");
    expect(rows[0]?.relativeTime).not.toBe("");
  });

  it("returns no sibling rows for a missing snapshot", () => {
    expect(timelineOverviewRecentEntries(undefined, NOW)).toEqual([]);
  });
});

describe("timeline overview presence and copy", () => {
  it("detects missing, empty and populated snapshots", () => {
    expect(hasTimelineOverviewData(undefined)).toBe(false);
    expect(
      hasTimelineOverviewData(
        overview({ counts: { project_entries: 0, project_kinds: 0, workspace_entries: 0 }, recent_entries: [] }),
      ),
    ).toBe(false);
    expect(hasTimelineOverviewData(overview())).toBe(true);
  });

  it("derives the footer summary and scope-aware empty copy", () => {
    expect(timelineOverviewSummaryLabel(overview())).toBe("4 entries · 3 kinds");
    expect(timelineOverviewSummaryLabel(undefined)).toBe("");
    expect(timelineOverviewEmptyDescription(true)).toContain("this project");
    expect(timelineOverviewEmptyDescription(false)).toContain("the studio");
  });
});

describe("timeline overview picker", () => {
  it("maps feed items into stable composite-key options", () => {
    const options = timelineOverviewPickerOptions(feed(), NOW);
    expect(options).toHaveLength(2);
    expect(options[0]?.value).toBe(ENTRY_KEY);
    expect(options[0]?.entryKey).toBe(ENTRY_KEY);
    expect(options[0]?.label).toContain("Asset");
    expect(options[0]?.label).toContain("Added hero character");
  });

  it("returns no options for an undefined or empty feed", () => {
    expect(timelineOverviewPickerOptions(undefined, NOW)).toEqual([]);
    expect(timelineOverviewPickerOptions({ total: 0, generated_at: "" }, NOW)).toEqual([]);
  });

  it("resolves the selected option and falls back to the first row", () => {
    const options = timelineOverviewPickerOptions(feed(), NOW);
    expect(timelineOverviewActiveOption(options, SIBLING_KEY)?.entryKey).toBe(SIBLING_KEY);
    expect(timelineOverviewActiveOption(options, "missing")?.entryKey).toBe(ENTRY_KEY);
    expect(timelineOverviewActiveOption([], "missing")).toBeUndefined();
  });
});
