import { describe, expect, it } from "vitest";

import {
  DEFAULT_ORGANIZATION_DOMAIN_OVERVIEW_RECENT_LIMIT,
  deriveOrganizationDomainOverview,
  organizationDomainOverviewQueryParams,
  validateOrganizationDomainOverviewArgs,
} from "./organizationDomainOverview";
import { deriveOrganizationFeed } from "./organizationFeed";
import { deriveOrganizationStats, MEMBER_ROLES } from "./organizationStats";
import type { OrganizationMemberRecord } from "./organizationStats";
import type { Organization, Project, User } from "./types";

const NOW = "2026-03-18T10:30:00.000Z";
const ORG_A = "0b5c1e2a-0000-4000-8000-0000000000aa";
const ORG_B = "0b5c1e2a-0000-4000-8000-0000000000bb";

const ORGANIZATIONS: readonly Organization[] = [
  { id: ORG_A, name: "Studio Northlight", slug: "studio-northlight", created_at: "2026-01-01T00:00:00.000Z" },
  { id: ORG_B, name: "Studio Southlight", slug: "studio-southlight", created_at: "2026-02-01T00:00:00.000Z" },
];

const USERS: readonly User[] = [
  { id: "user-1", email: "a@studio.local", display_name: "A", created_at: NOW },
  { id: "user-2", email: "b@studio.local", display_name: "B", created_at: NOW },
  { id: "user-3", email: "c@studio.local", display_name: "C", created_at: NOW },
];

const MEMBERS: readonly OrganizationMemberRecord[] = [
  { org_id: ORG_A, user_id: "user-1", email: "a@studio.local", display_name: "A", role: "owner", joined_at: NOW },
  { org_id: ORG_A, user_id: "user-2", email: "b@studio.local", display_name: "B", role: "admin", joined_at: NOW },
  { org_id: ORG_B, user_id: "user-3", email: "c@studio.local", display_name: "C", role: "member", joined_at: NOW },
];

const PROJECTS: readonly Project[] = [
  {
    id: "project-1",
    org_id: ORG_A,
    name: "P1",
    created_by: "user-1",
    created_at: NOW,
    updated_at: NOW,
  },
];

describe("deriveOrganizationDomainOverview", () => {
  it("returns a zero-filled snapshot for an empty scope", () => {
    const overview = deriveOrganizationDomainOverview([], [], [], [], NOW);
    expect(overview.counts).toEqual({
      total_organizations: 0,
      total_members: 0,
      total_users: 0,
      average_members_per_org: 0,
    });
    expect(overview.by_role).toEqual(MEMBER_ROLES.map((role) => ({ role, members: 0 })));
    expect(overview.by_organization).toEqual([]);
    expect(overview.recent_organizations).toEqual([]);
    expect(overview.newest_org_at).toBeNull();
    expect(overview.generated_at).toBe(NOW);
  });

  it("reuses the stats and feed projections so the views cannot drift", () => {
    const overview = deriveOrganizationDomainOverview(ORGANIZATIONS, MEMBERS, USERS, PROJECTS, NOW);
    const stats = deriveOrganizationStats(ORGANIZATIONS, MEMBERS, USERS, NOW);
    const feed = deriveOrganizationFeed(ORGANIZATIONS, MEMBERS, PROJECTS, NOW, {
      limit: DEFAULT_ORGANIZATION_DOMAIN_OVERVIEW_RECENT_LIMIT,
    });

    expect(overview.counts).toEqual({
      total_organizations: stats.total_organizations,
      total_members: stats.total_members,
      total_users: stats.total_users,
      average_members_per_org: stats.average_members_per_org,
    });
    expect(overview.by_role).toEqual(stats.by_role);
    expect(overview.by_organization).toEqual(stats.by_organization);
    expect(overview.newest_org_at).toBe(stats.newest_org_at);
    expect(overview.recent_organizations).toEqual(feed.items);
    expect(overview.counts.total_organizations).toBe(2);
    expect(overview.counts.total_users).toBe(3);
  });

  it("bounds only the recent page while counts and breakdowns stay whole-scope", () => {
    const whole = deriveOrganizationDomainOverview(ORGANIZATIONS, MEMBERS, USERS, PROJECTS, NOW);
    const limited = deriveOrganizationDomainOverview(ORGANIZATIONS, MEMBERS, USERS, PROJECTS, NOW, {
      recentLimit: 1,
    });

    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_role).toEqual(whole.by_role);
    expect(limited.by_organization).toEqual(whole.by_organization);
    expect(limited.newest_org_at).toBe(whole.newest_org_at);
    expect(limited.recent_organizations).toEqual(whole.recent_organizations?.slice(0, 1));
    expect(limited.recent_organizations).toHaveLength(1);
  });

  it("narrows the whole snapshot by org_id identically to stats/feed", () => {
    const scoped = deriveOrganizationDomainOverview(ORGANIZATIONS, MEMBERS, USERS, PROJECTS, NOW, {
      orgId: ORG_A,
    });
    const stats = deriveOrganizationStats(ORGANIZATIONS, MEMBERS, USERS, NOW, { orgId: ORG_A });
    const feed = deriveOrganizationFeed(ORGANIZATIONS, MEMBERS, PROJECTS, NOW, { orgId: ORG_A });

    expect(scoped.counts.total_organizations).toBe(1);
    expect(scoped.counts.total_members).toBe(2);
    // The user total is global and ignores the org scope, matching the backend.
    expect(scoped.counts.total_users).toBe(3);
    expect(scoped.counts).toEqual({
      total_organizations: stats.total_organizations,
      total_members: stats.total_members,
      total_users: stats.total_users,
      average_members_per_org: stats.average_members_per_org,
    });
    expect(scoped.recent_organizations).toEqual(feed.items);
    expect(scoped.recent_organizations).toHaveLength(1);
    expect(scoped.recent_organizations?.[0]?.org_id).toBe(ORG_A);
  });

  it("zero-fills an unknown-but-valid org scope without erroring", () => {
    const unknown = "0b5c1e2a-0000-4000-8000-0000000000ff";
    const empty = deriveOrganizationDomainOverview(ORGANIZATIONS, MEMBERS, USERS, PROJECTS, NOW, {
      orgId: unknown,
    });
    expect(empty.counts.total_organizations).toBe(0);
    expect(empty.by_role).toEqual(MEMBER_ROLES.map((role) => ({ role, members: 0 })));
    expect(empty.by_organization).toEqual([]);
    expect(empty.recent_organizations).toEqual([]);
    expect(empty.newest_org_at).toBeNull();
    expect(empty.counts.total_users).toBe(3);
  });
});

describe("validateOrganizationDomainOverviewArgs", () => {
  it("accepts absent options and valid filters/page bounds", () => {
    expect(() => validateOrganizationDomainOverviewArgs()).not.toThrow();
    expect(() =>
      validateOrganizationDomainOverviewArgs({ orgId: ORG_A, recentLimit: 50 }),
    ).not.toThrow();
  });

  it("shares the canonical 422 envelope for a malformed org id", () => {
    try {
      validateOrganizationDomainOverviewArgs({ orgId: "not-a-uuid" });
      throw new Error("expected validation to throw");
    } catch (error) {
      expect(error).toMatchObject({ status: 422, code: "validation_error" });
    }
  });

  it.each([0, 51, -1, 1.5])(
    "rejects an out-of-range recent_limit (%s) with the shared 422 envelope",
    (recentLimit) => {
      try {
        validateOrganizationDomainOverviewArgs({ recentLimit });
        throw new Error("expected validation to throw");
      } catch (error) {
        expect(error).toMatchObject({
          status: 422,
          code: "validation_error",
          details: [{ field: "recent_limit" }],
        });
      }
    },
  );
});

describe("organizationDomainOverviewQueryParams", () => {
  it("returns undefined params when unscoped", () => {
    expect(organizationDomainOverviewQueryParams()).toEqual({
      org_id: undefined,
      recent_limit: undefined,
    });
  });

  it("forwards the org scope and recent page bound", () => {
    expect(
      organizationDomainOverviewQueryParams({ orgId: ORG_A, recentLimit: 2 }),
    ).toEqual({ org_id: ORG_A, recent_limit: 2 });
  });
});
