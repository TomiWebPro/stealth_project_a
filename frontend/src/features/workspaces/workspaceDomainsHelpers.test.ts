import { describe, expect, it } from "vitest";
import type {
  Project,
  WorkspaceDomain,
  WorkspaceDomainEntry,
  WorkspaceDomains,
} from "../../lib/types";
import { WORKSPACE_DOMAINS } from "../../lib/workspaceDomains";
import { formatRelative } from "../home/format";
import {
  buildWorkspaceDomainsOptions,
  hasWorkspaceDomainsData,
  WORKSPACE_DOMAIN_FILTERS,
  WORKSPACE_DOMAIN_LABELS,
  workspaceDomainsCards,
  workspaceDomainsCountLabel,
  workspaceDomainsDaysLabel,
  workspaceDomainsDomainChipLabel,
  workspaceDomainsEmptyDescription,
  workspaceDomainsGeneratedAtLabel,
  workspaceDomainsRows,
  workspaceDomainsScopeChips,
  workspaceDomainsSummary,
  workspaceDomainsTopDomains,
} from "./workspaceDomainsHelpers";

const NOW = "2026-11-25T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);

function entry(domain: WorkspaceDomain, records: number, active_days: number): WorkspaceDomainEntry {
  return { domain, records, active_days };
}

function directory(overrides: Partial<WorkspaceDomains> = {}): WorkspaceDomains {
  return {
    domains: [entry("asset", 12, 4), entry("job", 5, 3), entry("project", 1, 1)],
    total_domains: 3,
    total_records: 18,
    total_active_days: 8,
    generated_at: NOW,
    ...overrides,
  };
}

function project(id: string, name: string): Project {
  return { id, name } as Project;
}

describe("buildWorkspaceDomainsOptions", () => {
  it("uses the unfiltered defaults", () => {
    expect(buildWorkspaceDomainsOptions(undefined, undefined)).toEqual({});
  });

  it("passes a domain and a trimmed project scope through to the hook", () => {
    expect(
      buildWorkspaceDomainsOptions("job", "  aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa  "),
    ).toEqual({ domain: "job", projectId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" });
  });

  it("omits a blank project scope", () => {
    expect(buildWorkspaceDomainsOptions("asset", "   ")).toEqual({ domain: "asset" });
  });
});

describe("domain vocabulary helpers", () => {
  it("labels every canonical domain exactly once", () => {
    expect(Object.keys(WORKSPACE_DOMAIN_LABELS).slice().sort()).toEqual(
      WORKSPACE_DOMAINS.slice().sort(),
    );
    expect(new Set(Object.values(WORKSPACE_DOMAIN_LABELS)).size).toBe(WORKSPACE_DOMAINS.length);
  });

  it("offers an all-domains chip plus one chip per canonical domain", () => {
    expect(WORKSPACE_DOMAIN_FILTERS.length).toBe(WORKSPACE_DOMAINS.length + 1);
    expect(WORKSPACE_DOMAIN_FILTERS[0]).toBeUndefined();
    expect(WORKSPACE_DOMAIN_FILTERS.slice(1)).toEqual(WORKSPACE_DOMAINS);
  });

  it("labels the all-domains chip and a concrete domain", () => {
    expect(workspaceDomainsDomainChipLabel(undefined)).toBe("All domains");
    expect(workspaceDomainsDomainChipLabel("conversation")).toBe("Conversations");
  });
});

describe("count formatting", () => {
  it("zero-fills invalid counts and separates thousands", () => {
    expect(workspaceDomainsCountLabel(undefined)).toBe("0");
    expect(workspaceDomainsCountLabel(-3)).toBe("0");
    expect(workspaceDomainsCountLabel(1.5)).toBe("0");
    expect(workspaceDomainsCountLabel(1234567)).toBe("1,234,567");
  });

  it("uses a singular day label only for one", () => {
    expect(workspaceDomainsDaysLabel(0)).toBe("0 days");
    expect(workspaceDomainsDaysLabel(1)).toBe("1 day");
    expect(workspaceDomainsDaysLabel(12)).toBe("12 days");
    expect(workspaceDomainsDaysLabel(undefined)).toBe("0 days");
  });
});

describe("workspaceDomainsRows", () => {
  it("zero-fills all 23 canonical domains in order when data is missing", () => {
    const rows = workspaceDomainsRows(undefined);
    expect(rows.map((row) => row.domain)).toEqual(WORKSPACE_DOMAINS);
    expect(rows.every((row) => row.records === 0 && row.activeDays === 0)).toBe(true);
    expect(rows.every((row) => !row.active && row.barWidth === "0%")).toBe(true);
  });

  it("maps populated entries and derives shares and pre-rounded bar widths", () => {
    const rows = workspaceDomainsRows(directory());
    const asset = rows.find((row) => row.domain === "asset");
    const job = rows.find((row) => row.domain === "job");
    expect(asset).toMatchObject({
      label: "Assets",
      records: 12,
      recordsLabel: "12",
      activeDays: 4,
      activeDaysLabel: "4 days",
      active: true,
      tone: "accent",
    });
    expect(job).toMatchObject({ records: 5, activeDays: 3, tone: "info" });
    expect(asset?.recordsShare).toBeCloseTo(12 / 18, 6);
    expect(asset?.barWidth).toBe("67%");
    expect(job?.barWidth).toBe("28%");
  });

  it("ignores unknown, malformed and duplicate entries without inflating buckets", () => {
    const dir = directory({
      domains: [
        entry("asset", 12, 4),
        entry("asset", 999, 999),
        entry("bogus" as WorkspaceDomain, 50, 50),
        { domain: "job", records: -4, active_days: 2 } as WorkspaceDomainEntry,
      ],
    });
    const rows = workspaceDomainsRows(dir);
    expect(rows.find((row) => row.domain === "asset")).toMatchObject({
      records: 12,
      activeDays: 4,
    });
    expect(rows.find((row) => row.domain === "job")).toMatchObject({
      records: 0,
      activeDays: 2,
      active: true,
    });
    expect(rows.reduce((sum, row) => sum + row.records, 0)).toBe(12);
  });

  it("marks a days-only domain active with a zero record bar", () => {
    const rows = workspaceDomainsRows(directory({ domains: [entry("tag", 0, 6)] }));
    const tag = rows.find((row) => row.domain === "tag");
    expect(tag).toMatchObject({ active: true, records: 0, activeDays: 6, barWidth: "0%" });
  });

  it("renders an empty directory safely with no division by zero", () => {
    const rows = workspaceDomainsRows(directory({ domains: [], total_records: 0 }));
    expect(rows.every((row) => row.recordsShare === 0 && row.barWidth === "0%")).toBe(true);
  });
});

describe("workspaceDomainsTopDomains", () => {
  it("returns active domains only, largest first, ties broken by domain id", () => {
    const rows = workspaceDomainsTopDomains(
      directory({
        domains: [entry("user", 5, 1), entry("asset", 5, 9), entry("job", 0, 2), entry("tag", 1, 0)],
      }),
    );
    expect(rows.map((row) => row.domain)).toEqual(["asset", "user", "tag", "job"]);
  });

  it("is empty for a missing payload", () => {
    expect(workspaceDomainsTopDomains(undefined)).toEqual([]);
  });
});

describe("workspaceDomainsCards", () => {
  it("derives four render-ready summary cards", () => {
    const cards = workspaceDomainsCards(directory());
    expect(cards.map((card) => card.key)).toEqual(["records", "active", "top", "days"]);
    expect(cards[0]).toMatchObject({ label: "Indexed records", value: "18" });
    expect(cards[1]?.value).toBe(`3 / ${WORKSPACE_DOMAINS.length}`);
    expect(cards[2]).toMatchObject({ label: "Largest domain", value: "Assets" });
    expect(cards[2]?.hint).toContain("12 records");
    expect(cards[3]).toMatchObject({ label: "Activity days", value: "8" });
  });

  it("is render-safe with no data", () => {
    const cards = workspaceDomainsCards(undefined);
    expect(cards[0]?.value).toBe("0");
    expect(cards[1]?.value).toBe(`0 / ${WORKSPACE_DOMAINS.length}`);
    expect(cards[2]?.value).toBe("—");
    expect(cards[2]?.hint).toBe("No domain data yet");
    expect(cards[3]?.value).toBe("0");
  });
});

describe("presence, summary and empty copy", () => {
  it("detects populated, empty and missing directories", () => {
    expect(hasWorkspaceDomainsData(directory())).toBe(true);
    expect(hasWorkspaceDomainsData(directory({ domains: [], total_records: 0, total_active_days: 0 }))).toBe(false);
    expect(hasWorkspaceDomainsData(undefined)).toBe(false);
    expect(hasWorkspaceDomainsData(directory({ total_records: 0, total_active_days: 0 }))).toBe(true);
  });

  it("summarizes the visible scope and authoritative record total", () => {
    expect(workspaceDomainsSummary(directory(), "job", true)).toBe("18 records · Jobs · one project");
    expect(workspaceDomainsSummary(undefined, undefined, false)).toBe(
      "0 records · All domains · all projects",
    );
  });

  it("describes the empty state for domain and project scopes", () => {
    expect(workspaceDomainsEmptyDescription("asset", true)).toContain("in this project");
    expect(workspaceDomainsEmptyDescription(undefined, false)).toContain("across the workspace");
    expect(workspaceDomainsEmptyDescription("asset", false)).toContain("assets domain");
  });
});

describe("workspaceDomainsGeneratedAtLabel", () => {
  it("formats a timestamp relative to the supplied clock", () => {
    expect(workspaceDomainsGeneratedAtLabel(directory({ generated_at: NOW }), NOW_MS)).toBe(
      formatRelative(NOW, NOW_MS),
    );
  });

  it("returns an empty string when no timestamp is present", () => {
    expect(workspaceDomainsGeneratedAtLabel(undefined)).toBe("");
    expect(workspaceDomainsGeneratedAtLabel(directory({ generated_at: undefined as never }))).toBe("");
  });
});

describe("workspaceDomainsScopeChips", () => {
  it("offers an all-projects chip plus deduplicated project chips with name fallbacks", () => {
    const chips = workspaceDomainsScopeChips([
      project("a", " Alpha "),
      project("a", "Duplicate"),
      project("b", "   "),
      { id: "" } as Project,
    ]);
    expect(chips).toEqual([
      { key: "all", label: "All projects", projectId: undefined },
      { key: "a", label: "Alpha", projectId: "a" },
      { key: "b", label: "b", projectId: "b" },
    ]);
  });

  it("is safe with a missing project list", () => {
    expect(workspaceDomainsScopeChips(undefined)).toEqual([
      { key: "all", label: "All projects", projectId: undefined },
    ]);
  });
});
