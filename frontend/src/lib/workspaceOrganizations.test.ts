import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import { MEMBER_ROLES } from "./organizationStats";
import type { OrganizationMemberRecord } from "./organizationStats";
import type { Organization, Project, User } from "./types";
import {
  DEFAULT_WORKSPACE_ORGANIZATIONS_BOARD_LIMIT,
  deriveWorkspaceOrganizations,
  validateWorkspaceOrganizationsBoardArgs,
  workspaceOrganizationsBoardQueryParams,
} from "./workspaceOrganizations";
import type { WorkspaceOrganizationsBoardOptions } from "./workspaceOrganizations";

const NOW = "2026-11-19T12:00:00.000Z";

const ORG_STUDIO = "00000000-0000-0000-0000-00000000000a";
const ORG_LAB = "00000000-0000-0000-0000-00000000000b";

const STUDIO: Organization = {
  id: ORG_STUDIO,
  name: "Studio",
  slug: "studio",
  created_at: "2026-01-02T00:00:00.000Z",
};
const LAB: Organization = {
  id: ORG_LAB,
  name: "Lab",
  slug: "lab",
  created_at: "2026-01-01T00:00:00.000Z",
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
const users: User[] = [ADA, BEN];

const members: OrganizationMemberRecord[] = [
  { user_id: ADA.id, email: ADA.email, display_name: ADA.display_name, role: "owner", joined_at: "2026-03-02T00:00:00.000Z", org_id: ORG_STUDIO },
  { user_id: BEN.id, email: BEN.email, display_name: BEN.display_name, role: "member", joined_at: "2026-02-02T00:00:00.000Z", org_id: ORG_STUDIO },
  { user_id: BEN.id, email: BEN.email, display_name: BEN.display_name, role: "admin", joined_at: "2026-02-03T00:00:00.000Z", org_id: ORG_LAB },
];

const projectStudio: Project = {
  id: "20000000-0000-0000-0000-000000000001",
  org_id: ORG_STUDIO,
  name: "Studio project",
  created_by: ADA.id,
  created_at: "2026-03-04T00:00:00.000Z",
  updated_at: "2026-03-05T00:00:00.000Z",
};
const projectLab: Project = {
  id: "20000000-0000-0000-0000-000000000002",
  org_id: ORG_LAB,
  name: "Lab project",
  created_by: BEN.id,
  created_at: "2026-03-06T00:00:00.000Z",
  updated_at: "2026-03-07T00:00:00.000Z",
};
const projects: Project[] = [projectStudio, projectLab];

const seeds = { organizations, members, users, projects, now: NOW };
const zeroRoles = MEMBER_ROLES.map((role) => ({ role, members: 0 }));

describe("deriveWorkspaceOrganizations", () => {
  it("pages organizations newest-first with a whole-scope total and zero-filled by_role breakdown", () => {
    const board = deriveWorkspaceOrganizations(seeds);
    expect(board.total).toBe(2);
    expect(board.generated_at).toBe(NOW);
    expect((board.organizations ?? []).map((row) => row.org_id)).toEqual([ORG_STUDIO, ORG_LAB]);
    expect(board.by_role).toEqual([
      { role: "owner", members: 1 },
      { role: "admin", members: 1 },
      { role: "member", members: 1 },
      { role: "viewer", members: 0 },
    ]);
  });

  it("reuses the canonical single-organization overview for every row (identity/counts/breakdown cannot drift)", () => {
    const board = deriveWorkspaceOrganizations(seeds);
    expect(board.organizations?.[0]).toMatchObject({
      org_id: ORG_STUDIO,
      name: STUDIO.name,
      slug: STUDIO.slug,
      created_at: STUDIO.created_at,
      counts: { members: 2, projects: 1 },
      by_role: [
        { role: "owner", members: 1 },
        { role: "admin", members: 0 },
        { role: "member", members: 1 },
        { role: "viewer", members: 0 },
      ],
    });
    expect(board.organizations?.[0]).not.toHaveProperty("recent_members");
    expect(board.organizations?.[0]).not.toHaveProperty("recent_projects");
    expect(board.organizations?.[1]?.counts).toEqual({ members: 1, projects: 1 });
  });

  it("bounds only the page: total and by_role describe the whole scope", () => {
    const board = deriveWorkspaceOrganizations(seeds, { limit: 1 });
    expect((board.organizations ?? []).map((row) => row.org_id)).toEqual([ORG_STUDIO]);
    expect(board.total).toBe(2);
    expect(board.by_role?.reduce((sum, bucket) => sum + bucket.members, 0)).toBe(3);
  });

  it("narrows only by_role for an org scope, leaving the organization list/rows/total global", () => {
    const board = deriveWorkspaceOrganizations(seeds, { orgId: ORG_LAB });
    expect((board.organizations ?? []).map((row) => row.org_id)).toEqual([ORG_STUDIO, ORG_LAB]);
    expect(board.total).toBe(2);
    expect(board.by_role).toEqual(
      zeroRoles.map((bucket) => (bucket.role === "admin" ? { ...bucket, members: 1 } : bucket)),
    );
    // Per-row counts/breakdowns still come from the global single-org overview.
    expect(board.organizations?.[0]?.counts).toEqual({ members: 2, projects: 1 });
  });

  it("zero-fills by_role for an unknown-but-valid org without dropping organizations", () => {
    const board = deriveWorkspaceOrganizations(seeds, { orgId: "00000000-0000-0000-0000-0000000000ff" });
    expect(board.total).toBe(2);
    expect(board.by_role).toEqual(zeroRoles);
  });

  it("combines org scope and limit", () => {
    const board = deriveWorkspaceOrganizations(seeds, { orgId: ORG_STUDIO, limit: 1 });
    expect((board.organizations ?? []).map((row) => row.org_id)).toEqual([ORG_STUDIO]);
    expect(board.total).toBe(2);
    expect(board.by_role).toEqual(
      zeroRoles.map((bucket) =>
        bucket.role === "owner" || bucket.role === "member"
          ? { ...bucket, members: 1 }
          : bucket,
      ),
    );
  });

  it("returns a zero-filled empty board for an empty scope (never an error)", () => {
    const board = deriveWorkspaceOrganizations({
      organizations: [], members: [], users: [], projects: [], now: NOW,
    });
    expect(board.organizations).toEqual([]);
    expect(board.total).toBe(0);
    expect(board.by_role).toEqual(zeroRoles);
    expect(board.generated_at).toBe(NOW);
  });

  it("uses a default page limit of 20", () => {
    expect(DEFAULT_WORKSPACE_ORGANIZATIONS_BOARD_LIMIT).toBe(20);
  });
});

describe("validateWorkspaceOrganizationsBoardArgs", () => {
  it("accepts no options and a fully populated valid option set", () => {
    expect(() => validateWorkspaceOrganizationsBoardArgs()).not.toThrow();
    expect(() => validateWorkspaceOrganizationsBoardArgs({ orgId: ORG_LAB, limit: 100 })).not.toThrow();
  });

  it.each([
    { orgId: "not-a-uuid" },
    { limit: 0 },
    { limit: 101 },
    { limit: 1.5 },
  ])("rejects an invalid option with a normalized 422 envelope (%o)", (bad) => {
    expect(() => validateWorkspaceOrganizationsBoardArgs(bad as WorkspaceOrganizationsBoardOptions)).toThrowError(
      ApiError,
    );
    try {
      validateWorkspaceOrganizationsBoardArgs(bad as WorkspaceOrganizationsBoardOptions);
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
    }
  });
});

describe("workspaceOrganizationsBoardQueryParams", () => {
  it("maps only the supplied filters into query-string values", () => {
    expect(workspaceOrganizationsBoardQueryParams()).toEqual({ org_id: undefined, limit: undefined });
    const options: WorkspaceOrganizationsBoardOptions = { orgId: ORG_STUDIO, limit: 5 };
    expect(workspaceOrganizationsBoardQueryParams(options)).toEqual({ org_id: ORG_STUDIO, limit: 5 });
  });
});
