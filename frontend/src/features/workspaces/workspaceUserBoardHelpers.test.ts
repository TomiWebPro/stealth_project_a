import { describe, expect, it } from "vitest";
import { MEMBER_ROLES } from "../../lib/organizationStats";
import type {
  Organization,
  RoleMemberCount,
  UserMembership,
  UserOverviewCounts,
  WorkspaceUserBoard,
  WorkspaceUserRow,
} from "../../lib/types";
import { formatRelative } from "../home/format";
import {
  buildWorkspaceUserBoardOptions,
  hasWorkspaceUserBoardData,
  WORKSPACE_USER_BOARD_LIMITS,
  workspaceUserBoardCountsLabel,
  workspaceUserBoardEmptyDescription,
  workspaceUserBoardGeneratedAtLabel,
  workspaceUserBoardMembershipLabels,
  workspaceUserBoardRoleBreakdown,
  workspaceUserBoardRows,
  workspaceUserBoardScopeChips,
  workspaceUserBoardSummary,
} from "./workspaceUserBoardHelpers";

const NOW = "2026-11-24T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);

function counts(overrides: Partial<UserOverviewCounts> = {}): UserOverviewCounts {
  return {
    organizations: 2,
    projects: 3,
    conversations: 4,
    comments: 5,
    presence: 6,
    ...overrides,
  };
}

function membership(overrides: Partial<UserMembership> = {}): UserMembership {
  return {
    org_id: "o1",
    org_name: "North Studio",
    role: "admin",
    joined_at: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function row(overrides: Partial<WorkspaceUserRow> = {}): WorkspaceUserRow {
  return {
    user_id: "u1",
    email: "ada@example.com",
    display_name: "Ada Lovelace",
    avatar_url: null,
    created_at: "2026-11-24T11:00:00.000Z",
    counts: counts(),
    memberships: [membership()],
    ...overrides,
  };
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

function board(overrides: Partial<WorkspaceUserBoard> = {}): WorkspaceUserBoard {
  return {
    users: [row()],
    total: 1,
    by_role: byRole(),
    generated_at: NOW,
    ...overrides,
  };
}

describe("buildWorkspaceUserBoardOptions", () => {
  it("uses the unfiltered default limit", () => {
    expect(buildWorkspaceUserBoardOptions()).toEqual({ limit: 20 });
  });

  it("passes the org scope and page size through to the hook", () => {
    expect(buildWorkspaceUserBoardOptions("o1", 50)).toEqual({ orgId: "o1", limit: 50 });
  });

  it("omits an empty org scope", () => {
    expect(buildWorkspaceUserBoardOptions("", 10)).toEqual({ limit: 10 });
  });

  it("offers only endpoint-valid page sizes", () => {
    expect(WORKSPACE_USER_BOARD_LIMITS.every((limit) => limit >= 1 && limit <= 100)).toBe(true);
  });
});

describe("workspaceUserBoardScopeChips", () => {
  it("always offers the unscoped All chip", () => {
    expect(workspaceUserBoardScopeChips(undefined)).toEqual([
      { key: "all", label: "All organizations", orgId: undefined },
    ]);
  });

  it("projects organizations with name/slug fallbacks and deduplicates ids", () => {
    const organizations = [
      { id: "o1", name: "North Studio", slug: "north" },
      { id: "o2", name: "  ", slug: "south" },
      { id: "o1", name: "Duplicate", slug: "dup" },
      { id: "o3", name: "  ", slug: "  " },
    ] as Organization[];
    expect(workspaceUserBoardScopeChips(organizations)).toEqual([
      { key: "all", label: "All organizations", orgId: undefined },
      { key: "o1", label: "North Studio", orgId: "o1" },
      { key: "o2", label: "south", orgId: "o2" },
      { key: "o3", label: "Unknown organization", orgId: "o3" },
    ]);
  });
});

describe("workspaceUserBoardCountsLabel", () => {
  it("renders the five canonical overview counts", () => {
    expect(workspaceUserBoardCountsLabel(counts())).toBe(
      "2 orgs · 3 projects · 4 chats · 5 comments · 6 presence",
    );
  });

  it("zero-fills a missing or malformed counts block", () => {
    expect(workspaceUserBoardCountsLabel(undefined)).toBe(
      "0 orgs · 0 projects · 0 chats · 0 comments · 0 presence",
    );
    expect(workspaceUserBoardCountsLabel({ organizations: -4 } as UserOverviewCounts)).toBe(
      "0 orgs · 0 projects · 0 chats · 0 comments · 0 presence",
    );
  });
});

describe("workspaceUserBoardMembershipLabels", () => {
  it("renders org and role with canonical role labels", () => {
    expect(workspaceUserBoardMembershipLabels([membership()])).toEqual(["North Studio · Admin"]);
  });

  it("falls back for blank org names and unknown roles", () => {
    expect(
      workspaceUserBoardMembershipLabels([
        membership({ org_name: "", role: "viewer" }),
        membership({ org_name: "X", role: "architect" as never }),
      ]),
    ).toEqual(["Unknown organization · Viewer", "X · architect"]);
  });

  it("returns no labels for a missing membership list", () => {
    expect(workspaceUserBoardMembershipLabels(undefined)).toEqual([]);
  });
});

describe("workspaceUserBoardRows", () => {
  it("maps the canonical board page into render-ready rows", () => {
    const rows = workspaceUserBoardRows(board(), NOW_MS);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      id: "u1",
      userId: "u1",
      displayName: "Ada Lovelace",
      email: "ada@example.com",
      avatarInitial: "A",
      hasAvatar: false,
      membershipLabels: ["North Studio · Admin"],
      countsLabel: "2 orgs · 3 projects · 4 chats · 5 comments · 6 presence",
      relativeTime: formatRelative("2026-11-24T11:00:00.000Z", NOW_MS),
    });
  });

  it("falls back to the email for a blank display name and marks a present avatar", () => {
    const [account] = workspaceUserBoardRows(
      board({ users: [row({ display_name: "  ", avatar_url: "https://img/u1.png" })] }),
      NOW_MS,
    );
    expect(account?.displayName).toBe("ada@example.com");
    expect(account?.avatarInitial).toBe("A");
    expect(account?.hasAvatar).toBe(true);
  });

  it("skips malformed ids, collapses duplicates and zero-fills missing fields", () => {
    const rows = workspaceUserBoardRows(
      board({
        users: [
          row(),
          row({ user_id: "u1", display_name: "Duplicate" }),
          row({ user_id: "", display_name: "Bad id" }),
          row({ user_id: "u2", created_at: "", counts: undefined, memberships: undefined }),
        ],
      }),
      NOW_MS,
    );
    expect(rows.map((account) => account.userId)).toEqual(["u1", "u2"]);
    expect(rows[1]?.displayName).toBe("Ada Lovelace");
    expect(rows[1]?.relativeTime).toBe("—");
    expect(rows[1]?.membershipLabels).toEqual([]);
  });

  it("returns no rows when the query has not settled", () => {
    expect(workspaceUserBoardRows(undefined, NOW_MS)).toEqual([]);
  });
});

describe("workspaceUserBoardRoleBreakdown", () => {
  it("returns a zero-filled chip for every canonical role in order", () => {
    const chips = workspaceUserBoardRoleBreakdown(board());
    expect(chips.map((chip) => chip.key)).toEqual(MEMBER_ROLES);
    expect(chips.map((chip) => [chip.label, chip.count])).toEqual([
      ["Owner", 1],
      ["Admin", 2],
      ["Member", 3],
      ["Viewer", 4],
    ]);
    expect(chips.every((chip) => chip.tone.length > 0)).toBe(true);
  });

  it("zero-fills missing and negative buckets", () => {
    const chips = workspaceUserBoardRoleBreakdown(
      board({ by_role: [{ role: "owner", members: -2 }, { role: "member", members: 7 }] }),
    );
    expect(chips.map((chip) => chip.count)).toEqual([0, 0, 7, 0]);
    expect(workspaceUserBoardRoleBreakdown(undefined).map((chip) => chip.count)).toEqual([0, 0, 0, 0]);
  });
});

describe("workspaceUserBoardSummary", () => {
  it("describes an empty board", () => {
    expect(workspaceUserBoardSummary([], 0)).toBe("No accounts");
  });

  it("uses the untruncated scope total and the newest visible name", () => {
    const rows = workspaceUserBoardRows(board({ total: 42 }), NOW_MS);
    expect(workspaceUserBoardSummary(rows, 42)).toBe("42 accounts in scope · newest: Ada Lovelace");
  });

  it("falls back to visible rows when the total is missing", () => {
    const rows = workspaceUserBoardRows(board(), NOW_MS);
    expect(workspaceUserBoardSummary(rows, undefined)).toBe("1 account in scope · newest: Ada Lovelace");
  });
});

describe("board presence and copy", () => {
  it("detects data from the authoritative total or the visible page", () => {
    expect(hasWorkspaceUserBoardData(board())).toBe(true);
    expect(hasWorkspaceUserBoardData(board({ total: 3, users: [] }))).toBe(true);
    expect(hasWorkspaceUserBoardData(board({ total: 0, users: [] }))).toBe(false);
    expect(hasWorkspaceUserBoardData(undefined)).toBe(false);
  });

  it("varies the empty copy by scope", () => {
    expect(workspaceUserBoardEmptyDescription(false)).toContain("join the studio");
    expect(workspaceUserBoardEmptyDescription(true)).toContain("organization scope");
  });

  it("formats the generated-at footer and tolerates a missing timestamp", () => {
    expect(workspaceUserBoardGeneratedAtLabel(board(), NOW_MS)).toBe(formatRelative(NOW, NOW_MS));
    expect(workspaceUserBoardGeneratedAtLabel(undefined, NOW_MS)).toBe("");
  });
});
