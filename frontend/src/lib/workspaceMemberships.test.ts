import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import { deriveMembershipFeed } from "./membershipFeed";
import { deriveMembershipOverview } from "./membershipOverview";
import { deriveMembershipStats } from "./membershipStats";
import {
  COMMENTS,
  CONVERSATIONS,
  ORGANIZATION_MEMBERS,
  ORGANIZATIONS,
  PRESENCE,
  PROJECTS,
  REFERENCE_NOW,
  USERS,
} from "./mock/data";
import type { MemberRole } from "./types";
import {
  DEFAULT_WORKSPACE_MEMBERSHIPS_BOARD_LIMIT,
  deriveWorkspaceMemberships,
  validateWorkspaceMembershipsBoardArgs,
  workspaceMembershipsBoardQueryParams,
} from "./workspaceMemberships";
import type {
  WorkspaceMembershipsBoardOptions,
  WorkspaceMembershipsBoardSeeds,
} from "./workspaceMemberships";

const ORG_ID = ORGANIZATIONS[0]?.id ?? "";
const ORPHAN_USER_ID = "0b5c1e2a-0000-4000-8000-0000000000ee";
const UNKNOWN_ORG = "0b5c1e2a-1000-4000-8000-000000000099";

function seeds(overrides: Partial<WorkspaceMembershipsBoardSeeds> = {}): WorkspaceMembershipsBoardSeeds {
  return {
    organizations: ORGANIZATIONS,
    users: USERS,
    members: ORGANIZATION_MEMBERS,
    projects: PROJECTS,
    conversations: CONVERSATIONS,
    comments: COMMENTS,
    presence: PRESENCE,
    now: REFERENCE_NOW,
    ...overrides,
  };
}

describe("deriveWorkspaceMemberships", () => {
  it("pages memberships newest-first with a whole-scope total", () => {
    const source = seeds();
    const board = deriveWorkspaceMemberships(source);
    const feed = deriveMembershipFeed(
      {
        organizations: source.organizations,
        users: source.users,
        members: source.members,
        now: source.now,
      },
      { limit: Number.MAX_SAFE_INTEGER },
    );
    expect(board.total).toBe(feed.total);
    expect(board.generated_at).toBe(REFERENCE_NOW);
    expect((board.memberships ?? []).map((row) => row.user_id)).toEqual(
      (feed.items ?? []).map((row) => row.user_id),
    );
  });

  it("reuses the canonical membership-overview counts so a row cannot drift", () => {
    const source = seeds();
    const board = deriveWorkspaceMemberships(source);
    const resolvable = (board.memberships ?? []).find((row) => row.user_id !== ORPHAN_USER_ID);
    expect(resolvable).toBeDefined();
    const overview = deriveMembershipOverview(
      resolvable?.org_id ?? "",
      resolvable?.user_id ?? "",
      source,
      { recentLimit: 0 },
    );
    expect(resolvable?.counts).toEqual(overview.counts);
    expect(resolvable).not.toHaveProperty("generated_at");
    expect(resolvable).not.toHaveProperty("recent_projects");
  });

  it("reuses the canonical membership-stats breakdowns unmodified", () => {
    const source = seeds();
    const board = deriveWorkspaceMemberships(source);
    const stats = deriveMembershipStats(
      { organizations: source.organizations, members: source.members, now: source.now },
    );
    expect(board.by_role).toEqual(stats.by_role);
    expect(board.by_organization).toEqual(stats.by_organization);
  });

  it("bounds only the page: total and breakdowns describe the whole scope", () => {
    const source = seeds();
    const board = deriveWorkspaceMemberships(source, { limit: 1 });
    expect(board.memberships).toHaveLength(1);
    expect(board.total).toBe(ORGANIZATION_MEMBERS.length);
    expect(board.by_role).toEqual(
      deriveMembershipStats({
        organizations: source.organizations,
        members: source.members,
        now: source.now,
      }).by_role,
    );
  });

  it("narrows rows, total and breakdowns together for a role scope", () => {
    const source = seeds();
    const board = deriveWorkspaceMemberships(source, { role: "viewer" });
    expect((board.memberships ?? []).map((row) => row.role)).toEqual(["viewer"]);
    expect(board.total).toBe(1);
    const stats = deriveMembershipStats(
      { organizations: source.organizations, members: source.members, now: source.now },
      { role: "viewer" },
    );
    expect(board.by_role).toEqual(stats.by_role);
    expect(board.by_organization).toEqual(stats.by_organization);
  });

  it("returns a zero-filled board for an unknown-but-valid org (never a 404)", () => {
    const source = seeds();
    const board = deriveWorkspaceMemberships(source, { orgId: UNKNOWN_ORG });
    expect(board.memberships).toEqual([]);
    expect(board.total).toBe(0);
    expect(board.generated_at).toBe(REFERENCE_NOW);
    expect(board.by_organization).toEqual([]);
    expect(board.by_role).toEqual(
      deriveMembershipStats(
        { organizations: source.organizations, members: source.members, now: source.now },
        { orgId: UNKNOWN_ORG },
      ).by_role,
    );
  });

  it("returns a zero-filled board for empty stores", () => {
    const board = deriveWorkspaceMemberships(seeds({ members: [], organizations: [] }));
    expect(board.memberships).toEqual([]);
    expect(board.total).toBe(0);
    expect(board.by_organization).toEqual([]);
    expect(board.by_role).toEqual(
      deriveMembershipStats({ organizations: [], members: [], now: REFERENCE_NOW }).by_role,
    );
  });

  it("keeps an orphan membership with feed identity and zero activity counts", () => {
    const board = deriveWorkspaceMemberships(seeds());
    const orphan = (board.memberships ?? []).find((row) => row.user_id === ORPHAN_USER_ID);
    expect(orphan).toBeDefined();
    expect(orphan?.avatar_url).toBeNull();
    expect(orphan?.org_name).toBe(ORGANIZATIONS[0]?.name);
    expect(orphan?.counts).toEqual({ projects: 0, conversations: 0, comments: 0, presence: 0 });
  });

  it("uses the canonical unknown-org fallback when the org is missing", () => {
    const board = deriveWorkspaceMemberships(
      seeds({ organizations: ORGANIZATIONS.filter((org) => org.id !== ORG_ID) }),
    );
    expect(board.memberships?.[0]?.org_name).toBe("Unknown organization");
    expect(board.memberships?.[0]?.counts).toEqual({
      projects: 0,
      conversations: 0,
      comments: 0,
      presence: 0,
    });
  });

  it("uses a default page limit of 20", () => {
    expect(DEFAULT_WORKSPACE_MEMBERSHIPS_BOARD_LIMIT).toBe(20);
  });
});

describe("validateWorkspaceMembershipsBoardArgs", () => {
  it("accepts no options and a fully populated valid option set", () => {
    expect(() => validateWorkspaceMembershipsBoardArgs()).not.toThrow();
    expect(() =>
      validateWorkspaceMembershipsBoardArgs({ orgId: ORG_ID, role: "owner", limit: 100 }),
    ).not.toThrow();
  });

  it.each([
    { orgId: "not-a-uuid" },
    { role: "superuser" as MemberRole },
    { limit: 0 },
    { limit: 101 },
    { limit: 1.5 },
  ])("rejects an invalid option with a normalized 422 envelope (%o)", (bad) => {
    expect(() =>
      validateWorkspaceMembershipsBoardArgs(bad as WorkspaceMembershipsBoardOptions),
    ).toThrowError(ApiError);
    try {
      validateWorkspaceMembershipsBoardArgs(bad as WorkspaceMembershipsBoardOptions);
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
    }
  });
});

describe("workspaceMembershipsBoardQueryParams", () => {
  it("maps only the supplied scope and page into query-string values", () => {
    expect(workspaceMembershipsBoardQueryParams()).toEqual({
      org_id: undefined,
      role: undefined,
      limit: undefined,
    });
    expect(workspaceMembershipsBoardQueryParams({ orgId: ORG_ID, role: "admin", limit: 5 })).toEqual({
      org_id: ORG_ID,
      role: "admin",
      limit: 5,
    });
  });
});
