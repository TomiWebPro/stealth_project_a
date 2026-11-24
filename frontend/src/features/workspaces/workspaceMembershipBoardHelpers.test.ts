import { describe, expect, it } from "vitest";
import { DEFAULT_WORKSPACE_MEMBERSHIPS_BOARD_LIMIT } from "../../lib/workspaceMemberships";
import type {
  MemberRole,
  MembershipStats,
  Organization,
  WorkspaceMembershipBoard,
  WorkspaceMembershipRow,
} from "../../lib/types";
import { formatRelative } from "../home/format";
import {
  buildWorkspaceMembershipBoardOptions,
  hasWorkspaceMembershipBoardData,
  WORKSPACE_MEMBERSHIP_BOARD_LIMITS,
  WORKSPACE_MEMBERSHIP_BOARD_ROLES,
  workspaceMembershipBoardAsStats,
  workspaceMembershipBoardCountsLabel,
  workspaceMembershipBoardEmptyDescription,
  workspaceMembershipBoardGeneratedAtLabel,
  workspaceMembershipBoardOrganizationBreakdown,
  workspaceMembershipBoardRoleBreakdown,
  workspaceMembershipBoardRoleFilterLabel,
  workspaceMembershipBoardRows,
  workspaceMembershipBoardScopeChips,
  workspaceMembershipBoardSummary,
} from "./workspaceMembershipBoardHelpers";

const NOW = "2026-11-24T12:00:00.000Z";
const ORG_ID = "org-a-12345678";
const USER_ID = "user-1-87654321";

function membershipRow(overrides: Partial<WorkspaceMembershipRow> = {}): WorkspaceMembershipRow {
  return {
    org_id: ORG_ID,
    org_name: "Acme Studio",
    org_slug: "acme",
    user_id: USER_ID,
    email: "ada@acme.test",
    display_name: "Ada Lovelace",
    avatar_url: null,
    role: "owner",
    joined_at: "2026-11-24T11:55:00.000Z",
    counts: { projects: 3, conversations: 2, comments: 5, presence: 1 },
    ...overrides,
  };
}

function board(overrides: Partial<WorkspaceMembershipBoard> = {}): WorkspaceMembershipBoard {
  return {
    memberships: [membershipRow()],
    total: 4,
    by_role: [
      { role: "owner", members: 2 },
      { role: "member", members: 2 },
    ],
    by_organization: [
      { org_id: ORG_ID, members: 3 },
      { org_id: "org-b-abcdef12", members: 1 },
    ],
    generated_at: NOW,
    ...overrides,
  };
}

describe("buildWorkspaceMembershipBoardOptions", () => {
  it("uses the transport default page size when unscoped", () => {
    expect(buildWorkspaceMembershipBoardOptions(undefined, undefined)).toEqual({
      limit: DEFAULT_WORKSPACE_MEMBERSHIPS_BOARD_LIMIT,
    });
  });

  it("passes a trimmed org id, role and explicit page size through to the hook", () => {
    expect(buildWorkspaceMembershipBoardOptions(`  ${ORG_ID}  `, "admin", 50)).toEqual({
      orgId: ORG_ID,
      role: "admin",
      limit: 50,
    });
  });

  it("drops a blank org id but keeps the role", () => {
    expect(buildWorkspaceMembershipBoardOptions("   ", "viewer", 10)).toEqual({
      role: "viewer",
      limit: 10,
    });
  });

  it("offers page sizes inside the endpoint's 1..100 bound", () => {
    expect(WORKSPACE_MEMBERSHIP_BOARD_LIMITS).toEqual([10, 20, 50]);
    expect(WORKSPACE_MEMBERSHIP_BOARD_LIMITS.every((value) => value >= 1 && value <= 100)).toBe(
      true,
    );
  });

  it("offers an all-roles sentinel followed by every canonical role", () => {
    expect(WORKSPACE_MEMBERSHIP_BOARD_ROLES[0]).toBeUndefined();
    expect(WORKSPACE_MEMBERSHIP_BOARD_ROLES.slice(1)).toEqual(["owner", "admin", "member", "viewer"]);
    expect(workspaceMembershipBoardRoleFilterLabel(undefined)).toBe("All roles");
    expect(workspaceMembershipBoardRoleFilterLabel("admin" as MemberRole)).toBe("Admin");
  });
});

describe("workspaceMembershipBoardScopeChips", () => {
  it("always starts with an unscoped All chip", () => {
    expect(workspaceMembershipBoardScopeChips(undefined)).toEqual([
      { key: "all", label: "All organizations", orgId: undefined },
    ]);
  });

  it("derives deduplicated friendly chips with fallbacks", () => {
    const org = (id: string, name: string, slug: string): Organization => ({
      id,
      name,
      slug,
      created_at: NOW,
    });
    const chips = workspaceMembershipBoardScopeChips([
      org(ORG_ID, "Acme Studio", "acme"),
      org(ORG_ID, "Duplicate", "dup"),
      org("org-b-abcdef12", "", "beta"),
      org("org-c-11111111", "  ", "  "),
    ]);
    expect(chips.map((chip) => [chip.key, chip.label])).toEqual([
      ["all", "All organizations"],
      [ORG_ID, "Acme Studio"],
      ["org-b-abcdef12", "beta"],
      ["org-c-11111111", "org-c-11…"],
    ]);
  });
});

describe("workspaceMembershipBoardCountsLabel", () => {
  it("derives all four overview-shared counts in a stable order", () => {
    expect(workspaceMembershipBoardCountsLabel(membershipRow())).toBe(
      "3 projects · 2 conversations · 5 comments · 1 session",
    );
  });

  it("zero-fills a malformed or missing counts block", () => {
    expect(workspaceMembershipBoardCountsLabel(undefined)).toBe(
      "0 projects · 0 conversations · 0 comments · 0 sessions",
    );
    expect(
      workspaceMembershipBoardCountsLabel(
        membershipRow({ counts: undefined as unknown as WorkspaceMembershipRow["counts"] }),
      ),
    ).toBe("0 projects · 0 conversations · 0 comments · 0 sessions");
  });
});

describe("workspaceMembershipBoardRows", () => {
  it("returns no rows for a missing snapshot", () => {
    expect(workspaceMembershipBoardRows(undefined, Date.parse(NOW))).toEqual([]);
  });

  it("derives canonical identity, role badge, counts and recency from a board row", () => {
    const rows = workspaceMembershipBoardRows(board(), Date.parse(NOW));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      key: `${ORG_ID}:${USER_ID}`,
      displayName: "Ada Lovelace",
      avatarInitial: "A",
      hasAvatar: false,
      orgName: "Acme Studio",
      orgHandle: "@acme",
      email: "ada@acme.test",
      roleLabel: "Owner",
      roleTone: "accent",
      countsLabel: "3 projects · 2 conversations · 5 comments · 1 session",
      joinedAt: "2026-11-24T11:55:00.000Z",
      relativeTime: formatRelative("2026-11-24T11:55:00.000Z", Date.parse(NOW)),
    });
  });

  it("skips malformed and duplicate keys and zero-fills missing fields", () => {
    const rows = workspaceMembershipBoardRows(
      board({
        memberships: [
          membershipRow(),
          membershipRow(),
          membershipRow({ org_id: "" }),
          membershipRow({ user_id: undefined as unknown as string }),
          membershipRow({
            org_id: "org-b-abcdef12",
            user_id: "user-2",
            display_name: "",
            email: "grace@acme.test",
            org_name: "",
            org_slug: "",
            role: "viewer" as MemberRole,
            counts: undefined as unknown as WorkspaceMembershipRow["counts"],
          }),
        ],
      }),
      Date.parse(NOW),
    );
    expect(rows.map((entry) => entry.key)).toEqual([
      `${ORG_ID}:${USER_ID}`,
      "org-b-abcdef12:user-2",
    ]);
    expect(rows[1]).toMatchObject({
      displayName: "grace@acme.test",
      orgName: "Unknown organization",
      orgHandle: "",
      roleLabel: "Viewer",
      roleTone: "neutral",
      countsLabel: "0 projects · 0 conversations · 0 comments · 0 sessions",
    });
  });
});

describe("workspaceMembershipBoardAsStats", () => {
  it("zero-fills a missing board into a render-safe stats snapshot", () => {
    expect(workspaceMembershipBoardAsStats()).toEqual<MembershipStats>({
      total_memberships: 0,
      total_organizations: 0,
      total_users: 0,
      by_role: [],
      by_organization: [],
      average_memberships_per_user: 0,
      newest_membership_at: null,
      generated_at: "",
    });
  });

  it("projects the whole-scope total, breakdowns and generated-at", () => {
    expect(workspaceMembershipBoardAsStats(board())).toMatchObject({
      total_memberships: 4,
      by_role: board().by_role,
      by_organization: board().by_organization,
      generated_at: NOW,
    });
  });
});

describe("workspaceMembershipBoard breakdowns", () => {
  it("keeps the canonical zero-filled owner/admin/member/viewer order with shares", () => {
    const chips = workspaceMembershipBoardRoleBreakdown(board());
    expect(chips.map((chip) => [chip.key, chip.count, chip.tone])).toEqual([
      ["owner", 2, "accent"],
      ["admin", 0, "info"],
      ["member", 2, "success"],
      ["viewer", 0, "neutral"],
    ]);
  });

  it("zero-fills all roles for an empty board", () => {
    expect(workspaceMembershipBoardRoleBreakdown().map((chip) => [chip.key, chip.count])).toEqual([
      ["owner", 0],
      ["admin", 0],
      ["member", 0],
      ["viewer", 0],
    ]);
  });

  it("sorts per-organization counts descending and resolves board row names", () => {
    const chips = workspaceMembershipBoardOrganizationBreakdown(board());
    expect(chips.map((chip) => [chip.key, chip.label, chip.count])).toEqual([
      [ORG_ID, "Acme Studio", 3],
      ["org-b-abcdef12", "org-b-ab…", 1],
    ]);
    expect(chips.every((chip) => chip.tone === "neutral")).toBe(true);
  });
});

describe("workspace membership board state helpers", () => {
  it("detects populated snapshots and empty/missing ones", () => {
    expect(hasWorkspaceMembershipBoardData(board())).toBe(true);
    expect(hasWorkspaceMembershipBoardData(board({ memberships: [], total: 0 }))).toBe(false);
    expect(hasWorkspaceMembershipBoardData(undefined)).toBe(false);
  });

  it("derives a scope-aware header summary", () => {
    const rows = workspaceMembershipBoardRows(board(), Date.parse(NOW));
    expect(workspaceMembershipBoardSummary(rows, board().total)).toBe(
      "4 memberships in scope · newest: Ada Lovelace in Acme Studio",
    );
    expect(workspaceMembershipBoardSummary([], 0)).toBe("No memberships");
    expect(workspaceMembershipBoardSummary(rows, 1)).toBe(
      "1 membership in scope · newest: Ada Lovelace in Acme Studio",
    );
  });

  it("uses a different empty description when scoped", () => {
    expect(workspaceMembershipBoardEmptyDescription(false)).toContain("as users join");
    expect(workspaceMembershipBoardEmptyDescription(true)).toContain("Try a different filter");
  });

  it("derives a relative generated-at footer, empty when missing", () => {
    expect(workspaceMembershipBoardGeneratedAtLabel(board(), Date.parse(NOW))).toBe(
      formatRelative(NOW, Date.parse(NOW)),
    );
    expect(workspaceMembershipBoardGeneratedAtLabel(undefined, Date.parse(NOW))).toBe("");
  });
});
