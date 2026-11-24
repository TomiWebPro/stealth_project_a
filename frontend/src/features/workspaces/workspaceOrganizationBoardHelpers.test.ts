import { describe, expect, it } from "vitest";
import { MEMBER_ROLES } from "../../lib/organizationStats";
import type {
  Organization,
  OrganizationOverviewCounts,
  RoleMemberCount,
  WorkspaceOrganizationBoard,
  WorkspaceOrganizationRow,
} from "../../lib/types";
import { formatRelative } from "../home/format";
import { organizationRoleRows } from "./organizationStatsHelpers";
import {
  buildWorkspaceOrganizationBoardOptions,
  hasWorkspaceOrganizationBoardData,
  WORKSPACE_ORGANIZATION_BOARD_LIMITS,
  workspaceOrganizationBoardCountsLabel,
  workspaceOrganizationBoardEmptyDescription,
  workspaceOrganizationBoardGeneratedAtLabel,
  workspaceOrganizationBoardRoleBreakdown,
  workspaceOrganizationBoardRowRoleLabel,
  workspaceOrganizationBoardRows,
  workspaceOrganizationBoardScopeChips,
  workspaceOrganizationBoardSummary,
} from "./workspaceOrganizationBoardHelpers";

const NOW = "2026-11-24T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);
const ORG_ID = "11111111-1111-4111-8111-111111111111";

function counts(overrides: Partial<OrganizationOverviewCounts> = {}): OrganizationOverviewCounts {
  return { members: 5, projects: 3, ...overrides };
}

function byRole(overrides: Partial<RoleMemberCount>[] = []): RoleMemberCount[] {
  const base: RoleMemberCount[] = [
    { role: "owner", members: 1 },
    { role: "admin", members: 2 },
    { role: "member", members: 3 },
    { role: "viewer", members: 4 },
  ];
  for (const override of overrides) {
    const index = base.findIndex((bucket) => bucket.role === override.role);
    if (index >= 0) base[index] = { ...base[index], ...override } as RoleMemberCount;
    else base.push(override as RoleMemberCount);
  }
  return base;
}

function row(overrides: Partial<WorkspaceOrganizationRow> = {}): WorkspaceOrganizationRow {
  return {
    org_id: ORG_ID,
    name: "North Studio",
    slug: "north",
    created_at: "2026-11-24T11:00:00.000Z",
    counts: counts(),
    by_role: byRole(),
    ...overrides,
  };
}

function board(overrides: Partial<WorkspaceOrganizationBoard> = {}): WorkspaceOrganizationBoard {
  return {
    organizations: [row()],
    total: 1,
    by_role: byRole(),
    generated_at: NOW,
    ...overrides,
  };
}

describe("buildWorkspaceOrganizationBoardOptions", () => {
  it("uses the unfiltered default limit", () => {
    expect(buildWorkspaceOrganizationBoardOptions()).toEqual({ limit: 20 });
  });

  it("passes the org scope and page size through to the hook", () => {
    expect(buildWorkspaceOrganizationBoardOptions(ORG_ID, 50)).toEqual({ orgId: ORG_ID, limit: 50 });
  });

  it("omits an empty org scope", () => {
    expect(buildWorkspaceOrganizationBoardOptions("", 10)).toEqual({ limit: 10 });
  });

  it("offers only endpoint-valid page sizes", () => {
    expect(WORKSPACE_ORGANIZATION_BOARD_LIMITS.every((limit) => limit >= 1 && limit <= 100)).toBe(true);
  });
});

describe("workspaceOrganizationBoardScopeChips", () => {
  it("always offers the unscoped All chip", () => {
    expect(workspaceOrganizationBoardScopeChips(undefined)).toEqual([
      { key: "all", label: "All organizations", orgId: undefined },
    ]);
  });

  it("projects organizations with name/slug fallbacks and deduplicates ids", () => {
    const organizations = [
      { id: ORG_ID, name: "North Studio", slug: "north" },
      { id: "o2", name: "  ", slug: "south" },
      { id: ORG_ID, name: "Duplicate", slug: "dup" },
      { id: "o3", name: "  ", slug: "  " },
    ] as Organization[];
    expect(workspaceOrganizationBoardScopeChips(organizations)).toEqual([
      { key: "all", label: "All organizations", orgId: undefined },
      { key: ORG_ID, label: "North Studio", orgId: ORG_ID },
      { key: "o2", label: "south", orgId: "o2" },
      { key: "o3", label: "Unknown organization", orgId: "o3" },
    ]);
  });
});

describe("workspaceOrganizationBoardCountsLabel", () => {
  it("renders the canonical overview counts with correct plurals", () => {
    expect(workspaceOrganizationBoardCountsLabel(counts())).toBe("5 members · 3 projects");
    expect(workspaceOrganizationBoardCountsLabel(counts({ members: 1, projects: 1 }))).toBe(
      "1 member · 1 project",
    );
  });

  it("zero-fills a missing or malformed counts block", () => {
    expect(workspaceOrganizationBoardCountsLabel(undefined)).toBe("0 members · 0 projects");
    expect(workspaceOrganizationBoardCountsLabel({ members: -4 } as OrganizationOverviewCounts)).toBe(
      "0 members · 0 projects",
    );
  });
});

describe("role breakdown helpers", () => {
  it("returns a zero-filled chip for every canonical role in order", () => {
    const chips = workspaceOrganizationBoardRoleBreakdown(board());
    expect(chips.map((chip) => chip.key)).toEqual(MEMBER_ROLES);
    expect(chips.map((chip) => [chip.label, chip.count])).toEqual([
      ["Owner", 1],
      ["Admin", 2],
      ["Member", 3],
      ["Viewer", 4],
    ]);
    expect(chips.every((chip) => chip.tone.length > 0)).toBe(true);
  });

  it("agrees with the canonical org-stats role derivation (no drift)", () => {
    const buckets = byRole([{ role: "member", members: 9 }]);
    const chips = workspaceOrganizationBoardRoleBreakdown(board({ by_role: buckets }));
    const canonical = organizationRoleRows({ by_role: buckets } as never);
    expect(chips.map((chip) => [chip.key, chip.label, chip.count, chip.tone])).toEqual(
      canonical.map((row) => [row.role, row.label, row.count, row.tone]),
    );
  });

  it("zero-fills missing and negative buckets", () => {
    const chips = workspaceOrganizationBoardRoleBreakdown(
      board({ by_role: [{ role: "owner", members: -2 }, { role: "member", members: 7 }] }),
    );
    expect(chips.map((chip) => chip.count)).toEqual([0, 0, 7, 0]);
    expect(workspaceOrganizationBoardRoleBreakdown(undefined).map((chip) => chip.count)).toEqual([
      0, 0, 0, 0,
    ]);
  });

  it("renders only active roles for a row, or a stable empty label", () => {
    expect(workspaceOrganizationBoardRowRoleLabel(byRole())).toBe(
      "Owner 1 · Admin 2 · Member 3 · Viewer 4",
    );
    expect(workspaceOrganizationBoardRowRoleLabel([{ role: "owner", members: 2 }])).toBe("Owner 2");
    expect(workspaceOrganizationBoardRowRoleLabel(undefined)).toBe("No members");
  });
});

describe("workspaceOrganizationBoardRows", () => {
  it("maps the canonical board page into render-ready rows", () => {
    const rows = workspaceOrganizationBoardRows(board(), NOW_MS);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      id: ORG_ID,
      orgId: ORG_ID,
      displayName: "North Studio",
      slugLabel: "@north",
      shortIdLabel: ORG_ID.slice(0, 8) + "…",
      countsLabel: "5 members · 3 projects",
      roleLabel: "Owner 1 · Admin 2 · Member 3 · Viewer 4",
      relativeTime: formatRelative("2026-11-24T11:00:00.000Z", NOW_MS),
    });
  });

  it("falls back from a blank name to the slug, then a stable placeholder", () => {
    const [first] = workspaceOrganizationBoardRows(
      board({ organizations: [row({ name: "  " })] }),
      NOW_MS,
    );
    expect(first?.displayName).toBe("north");
    const [second] = workspaceOrganizationBoardRows(
      board({ organizations: [row({ name: "  ", slug: "  " })] }),
      NOW_MS,
    );
    expect(second?.displayName).toBe("Unknown organization");
    expect(second?.slugLabel).toBe("—");
  });

  it("skips malformed ids, collapses duplicates and zero-fills missing fields", () => {
    const rows = workspaceOrganizationBoardRows(
      board({
        organizations: [
          row(),
          row({ name: "Duplicate", slug: "dup" }),
          row({ org_id: "", name: "Bad id" }),
          row({ org_id: "o2", created_at: "", counts: undefined, by_role: undefined }),
        ],
      }),
      NOW_MS,
    );
    expect(rows.map((entry) => entry.orgId)).toEqual([ORG_ID, "o2"]);
    expect(rows[1]?.displayName).toBe("North Studio");
    expect(rows[1]?.relativeTime).toBe("—");
    expect(rows[1]?.countsLabel).toBe("0 members · 0 projects");
    expect(rows[1]?.roleLabel).toBe("No members");
  });

  it("returns no rows when the query has not settled", () => {
    expect(workspaceOrganizationBoardRows(undefined, NOW_MS)).toEqual([]);
  });
});

describe("workspaceOrganizationBoardSummary", () => {
  it("describes an empty board", () => {
    expect(workspaceOrganizationBoardSummary([], 0)).toBe("No organizations");
  });

  it("uses the untruncated scope total and the newest visible name", () => {
    const rows = workspaceOrganizationBoardRows(board({ total: 42 }), NOW_MS);
    expect(workspaceOrganizationBoardSummary(rows, 42)).toBe(
      "42 organizations in scope · newest: North Studio",
    );
  });

  it("falls back to visible rows when the total is missing", () => {
    const rows = workspaceOrganizationBoardRows(board(), NOW_MS);
    expect(workspaceOrganizationBoardSummary(rows, undefined)).toBe(
      "1 organization in scope · newest: North Studio",
    );
  });
});

describe("board presence and copy", () => {
  it("detects data from the authoritative total or the visible page", () => {
    expect(hasWorkspaceOrganizationBoardData(board())).toBe(true);
    expect(hasWorkspaceOrganizationBoardData(board({ total: 3, organizations: [] }))).toBe(true);
    expect(hasWorkspaceOrganizationBoardData(board({ total: 0, organizations: [] }))).toBe(false);
    expect(hasWorkspaceOrganizationBoardData(undefined)).toBe(false);
  });

  it("varies the empty copy by scope", () => {
    expect(workspaceOrganizationBoardEmptyDescription(false)).toContain("team spaces");
    expect(workspaceOrganizationBoardEmptyDescription(true)).toContain("scope");
  });

  it("formats the generated-at footer and tolerates a missing timestamp", () => {
    expect(workspaceOrganizationBoardGeneratedAtLabel(board(), NOW_MS)).toBe(
      formatRelative(NOW, NOW_MS),
    );
    expect(workspaceOrganizationBoardGeneratedAtLabel(undefined, NOW_MS)).toBe("");
  });
});
