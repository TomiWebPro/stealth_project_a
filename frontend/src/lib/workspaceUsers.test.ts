import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import { MEMBER_ROLES } from "./organizationStats";
import type { OrganizationMemberRecord } from "./organizationStats";
import type {
  Comment,
  Conversation,
  Organization,
  Presence,
  Project,
  User,
} from "./types";
import {
  DEFAULT_WORKSPACE_USERS_BOARD_LIMIT,
  deriveWorkspaceUsers,
  validateWorkspaceUsersBoardArgs,
  workspaceUsersBoardQueryParams,
} from "./workspaceUsers";
import type { WorkspaceUsersBoardOptions } from "./workspaceUsers";

const NOW = "2026-11-19T12:00:00.000Z";

const ORG_STUDIO = "00000000-0000-0000-0000-00000000000a";
const ORG_LAB = "00000000-0000-0000-0000-00000000000b";

const STUDIO: Organization = {
  id: ORG_STUDIO,
  name: "Studio",
  slug: "studio",
  created_at: "2026-01-01T00:00:00.000Z",
};
const LAB: Organization = {
  id: ORG_LAB,
  name: "Lab",
  slug: "lab",
  created_at: "2026-01-02T00:00:00.000Z",
};
const organizations: Organization[] = [STUDIO, LAB];

const ADA: User = {
  id: "10000000-0000-0000-0000-000000000001",
  email: "ada@example.com",
  display_name: "Ada",
  avatar_url: "https://example.com/ada.png",
  created_at: "2026-03-01T00:00:00.000Z",
};
const BEN: User = {
  id: "10000000-0000-0000-0000-000000000002",
  email: "ben@example.com",
  display_name: "Ben",
  created_at: "2026-02-01T00:00:00.000Z",
};
const CY: User = {
  id: "10000000-0000-0000-0000-000000000003",
  email: "cy@example.com",
  display_name: "Cy",
  created_at: "2026-01-01T00:00:00.000Z",
};
const users: User[] = [ADA, BEN, CY];

const members: OrganizationMemberRecord[] = [
  { user_id: ADA.id, email: ADA.email, display_name: ADA.display_name, role: "owner", joined_at: "2026-03-02T00:00:00.000Z", org_id: ORG_STUDIO },
  { user_id: ADA.id, email: ADA.email, display_name: ADA.display_name, role: "admin", joined_at: "2026-03-03T00:00:00.000Z", org_id: ORG_LAB },
  { user_id: BEN.id, email: BEN.email, display_name: BEN.display_name, role: "member", joined_at: "2026-02-02T00:00:00.000Z", org_id: ORG_STUDIO },
  { user_id: CY.id, email: CY.email, display_name: CY.display_name, role: "viewer", joined_at: "2026-01-02T00:00:00.000Z", org_id: ORG_LAB },
];

const PROJECT: Project = {
  id: "20000000-0000-0000-0000-000000000001",
  org_id: ORG_STUDIO,
  name: "Ada project",
  created_by: ADA.id,
  created_at: "2026-03-04T00:00:00.000Z",
  updated_at: "2026-03-05T00:00:00.000Z",
};
const projects: Project[] = [PROJECT];

const CHAT: Conversation = {
  id: "30000000-0000-0000-0000-000000000001",
  project_id: PROJECT.id,
  title: "Ada chat",
  created_by: ADA.id,
  created_at: "2026-03-06T00:00:00.000Z",
  updated_at: "2026-03-06T00:00:00.000Z",
};
const conversations: Conversation[] = [CHAT];

const comments: Comment[] = [
  { id: "40000000-0000-0000-0000-000000000001", project_id: PROJECT.id, author_id: ADA.id, body: "one", created_at: "2026-03-07T00:00:00.000Z" },
  { id: "40000000-0000-0000-0000-000000000002", project_id: PROJECT.id, author_id: ADA.id, body: "two", created_at: "2026-03-08T00:00:00.000Z" },
  { id: "40000000-0000-0000-0000-000000000003", project_id: PROJECT.id, author_id: BEN.id, body: "three", created_at: "2026-02-03T00:00:00.000Z" },
];

const presence: Presence[] = [
  { user_id: ADA.id, project_id: PROJECT.id, state: "online", last_seen_at: "2026-03-09T00:00:00.000Z" },
];

const seeds = { users, organizations, members, projects, conversations, comments, presence, now: NOW };
const zeroRoles = MEMBER_ROLES.map((role) => ({ role, members: 0 }));

describe("deriveWorkspaceUsers", () => {
  it("pages accounts newest-first with a whole-scope total and zero-filled by_role breakdown", () => {
    const board = deriveWorkspaceUsers(seeds);
    expect(board.total).toBe(3);
    expect(board.generated_at).toBe(NOW);
    expect((board.users ?? []).map((row) => row.user_id)).toEqual([ADA.id, BEN.id, CY.id]);
    expect(board.by_role).toEqual([
      { role: "owner", members: 1 },
      { role: "admin", members: 1 },
      { role: "member", members: 1 },
      { role: "viewer", members: 1 },
    ]);
  });

  it("reuses the canonical single-user overview for every row (identity/counts/memberships cannot drift)", () => {
    const board = deriveWorkspaceUsers(seeds);
    expect(board.users?.[0]).toMatchObject({
      user_id: ADA.id,
      email: ADA.email,
      display_name: "Ada",
      avatar_url: ADA.avatar_url,
      created_at: ADA.created_at,
      counts: { organizations: 2, projects: 1, conversations: 1, comments: 2, presence: 1 },
    });
    expect(board.users?.[0]?.memberships).toHaveLength(2);
    expect(board.users?.[0]).not.toHaveProperty("recent_projects");
    expect(board.users?.[0]).not.toHaveProperty("recent_comments");
    expect(board.users?.[2]?.counts).toEqual({
      organizations: 1,
      projects: 0,
      conversations: 0,
      comments: 0,
      presence: 0,
    });
  });

  it("bounds only the page: total and by_role describe the whole scope", () => {
    const board = deriveWorkspaceUsers(seeds, { limit: 2 });
    expect((board.users ?? []).map((row) => row.user_id)).toEqual([ADA.id, BEN.id]);
    expect(board.total).toBe(3);
    expect(board.by_role?.reduce((sum, bucket) => sum + bucket.members, 0)).toBe(4);
  });

  it("narrows only by_role for an org scope, leaving the account list/rows/total global", () => {
    const board = deriveWorkspaceUsers(seeds, { orgId: ORG_STUDIO });
    expect((board.users ?? []).map((row) => row.user_id)).toEqual([ADA.id, BEN.id, CY.id]);
    expect(board.total).toBe(3);
    expect(board.by_role).toEqual(
      zeroRoles.map((bucket) =>
        bucket.role === "owner" || bucket.role === "member"
          ? { ...bucket, members: 1 }
          : bucket,
      ),
    );
    // Per-row memberships/counts still come from the global single-user overview.
    expect(board.users?.[0]?.counts.organizations).toBe(2);
    expect(board.users?.[0]?.memberships).toHaveLength(2);
  });

  it("zero-fills by_role for an unknown-but-valid org without dropping accounts", () => {
    const board = deriveWorkspaceUsers(seeds, { orgId: "00000000-0000-0000-0000-0000000000ff" });
    expect(board.total).toBe(3);
    expect(board.by_role).toEqual(zeroRoles);
  });

  it("combines org scope and limit", () => {
    const board = deriveWorkspaceUsers(seeds, { orgId: ORG_LAB, limit: 1 });
    expect((board.users ?? []).map((row) => row.user_id)).toEqual([ADA.id]);
    expect(board.total).toBe(3);
    expect(board.by_role).toEqual(
      zeroRoles.map((bucket) =>
        bucket.role === "admin" || bucket.role === "viewer"
          ? { ...bucket, members: 1 }
          : bucket,
      ),
    );
  });

  it("returns a zero-filled empty board for an empty scope (never an error)", () => {
    const board = deriveWorkspaceUsers({
      users: [], organizations: [], members: [], projects: [],
      conversations: [], comments: [], presence: [], now: NOW,
    });
    expect(board.users).toEqual([]);
    expect(board.total).toBe(0);
    expect(board.by_role).toEqual(zeroRoles);
    expect(board.generated_at).toBe(NOW);
  });

  it("uses a default page limit of 20", () => {
    expect(DEFAULT_WORKSPACE_USERS_BOARD_LIMIT).toBe(20);
  });
});

describe("validateWorkspaceUsersBoardArgs", () => {
  it("accepts no options and a fully populated valid option set", () => {
    expect(() => validateWorkspaceUsersBoardArgs()).not.toThrow();
    expect(() => validateWorkspaceUsersBoardArgs({ orgId: ORG_LAB, limit: 100 })).not.toThrow();
  });

  it.each([
    { orgId: "not-a-uuid" },
    { limit: 0 },
    { limit: 101 },
    { limit: 1.5 },
  ])("rejects an invalid option with a normalized 422 envelope (%o)", (bad) => {
    expect(() => validateWorkspaceUsersBoardArgs(bad as WorkspaceUsersBoardOptions)).toThrowError(
      ApiError,
    );
    try {
      validateWorkspaceUsersBoardArgs(bad as WorkspaceUsersBoardOptions);
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
    }
  });
});

describe("workspaceUsersBoardQueryParams", () => {
  it("maps only the supplied filters into query-string values", () => {
    expect(workspaceUsersBoardQueryParams()).toEqual({ org_id: undefined, limit: undefined });
    const options: WorkspaceUsersBoardOptions = { orgId: ORG_STUDIO, limit: 5 };
    expect(workspaceUsersBoardQueryParams(options)).toEqual({ org_id: ORG_STUDIO, limit: 5 });
  });
});
