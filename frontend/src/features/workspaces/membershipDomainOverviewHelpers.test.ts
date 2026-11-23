import { describe, expect, it } from "vitest";
import type { MembershipDomainOverview, MembershipFeedItem } from "../../lib/types";
import {
  buildMembershipDomainOverviewOptions,
  DEFAULT_MEMBERSHIP_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasMembershipDomainOverviewData,
  MEMBERSHIP_DOMAIN_OVERVIEW_RECENT_LIMITS,
  MEMBERSHIP_DOMAIN_OVERVIEW_ROLES,
  membershipDomainOverviewAsFeed,
  membershipDomainOverviewAsStats,
  membershipDomainOverviewAverageLabel,
  membershipDomainOverviewEmptyDescription,
  membershipDomainOverviewGeneratedAtLabel,
  membershipDomainOverviewLimitChipLabel,
  membershipDomainOverviewNewestLabel,
  membershipDomainOverviewOrganizationRows,
  membershipDomainOverviewRecentRows,
  membershipDomainOverviewRoleFilterLabel,
  membershipDomainOverviewRoleRows,
  membershipDomainOverviewStatRows,
  membershipDomainOverviewSummary,
} from "./membershipDomainOverviewHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");

const ORG_A = "11111111-1111-4111-8111-111111111111";
const ORG_B = "22222222-2222-4222-8222-222222222222";
const USER_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const USER_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

function member(overrides: Partial<MembershipFeedItem> = {}): MembershipFeedItem {
  return {
    org_id: ORG_A,
    org_name: "Aurora Labs",
    org_slug: "aurora-labs",
    user_id: USER_A,
    email: "owner@aurora.test",
    display_name: "Ada Lovelace",
    role: "owner",
    joined_at: "2026-01-01T00:30:00Z",
    ...overrides,
  };
}

function overview(overrides: Partial<MembershipDomainOverview> = {}): MembershipDomainOverview {
  return {
    counts: {
      total_memberships: 5,
      total_organizations: 2,
      total_users: 7,
      average_memberships_per_user: 2.5,
    },
    by_role: [
      { role: "owner", members: 2 },
      { role: "admin", members: 1 },
      { role: "member", members: 1 },
      { role: "viewer", members: 1 },
    ],
    by_organization: [
      { org_id: ORG_A, members: 4 },
      { org_id: ORG_B, members: 1 },
    ],
    recent_memberships: [
      member(),
      member({
        org_id: ORG_B,
        org_name: "Beacon Studio",
        org_slug: "beacon",
        user_id: USER_B,
        email: "viewer@beacon.test",
        display_name: "Grace Hopper",
        role: "viewer",
      }),
    ],
    newest_membership_at: "2026-01-01T00:30:00Z",
    generated_at: "2026-01-01T00:59:30Z",
    ...overrides,
  };
}

describe("membershipDomainOverviewHelpers", () => {
  describe("query options and chips", () => {
    it("uses the router default limit and the canonical role filters", () => {
      expect(DEFAULT_MEMBERSHIP_DOMAIN_OVERVIEW_RECENT_LIMIT).toBe(5);
      expect(MEMBERSHIP_DOMAIN_OVERVIEW_RECENT_LIMITS).toEqual([5, 10, 25]);
      expect(MEMBERSHIP_DOMAIN_OVERVIEW_ROLES).toEqual([undefined, "owner", "admin", "member", "viewer"]);
    });

    it("omits unset org/role scopes and keeps a bounded recent limit", () => {
      expect(buildMembershipDomainOverviewOptions(undefined, undefined, 10)).toEqual({ recentLimit: 10 });
      expect(buildMembershipDomainOverviewOptions(ORG_A, "admin", 25)).toEqual({
        orgId: ORG_A,
        role: "admin",
        recentLimit: 25,
      });
    });

    it("labels role and recent-page chips", () => {
      expect(membershipDomainOverviewRoleFilterLabel(undefined)).toBe("All roles");
      expect(membershipDomainOverviewRoleFilterLabel("owner")).toBe("Owner");
      expect(membershipDomainOverviewLimitChipLabel(25)).toBe("25");
    });
  });

  describe("canonical projections", () => {
    it("maps whole-scope counts and breakdowns onto MembershipStats", () => {
      expect(membershipDomainOverviewAsStats(overview())).toEqual({
        total_memberships: 5,
        total_organizations: 2,
        total_users: 7,
        by_role: overview().by_role,
        by_organization: overview().by_organization,
        average_memberships_per_user: 2.5,
        newest_membership_at: "2026-01-01T00:30:00Z",
        generated_at: "2026-01-01T00:59:30Z",
      });
    });

    it("uses the whole-scope membership total for the feed projection, not the page size", () => {
      const feed = membershipDomainOverviewAsFeed(overview());
      expect(feed.total).toBe(5);
      expect(feed.items).toHaveLength(2);
      expect(feed.generated_at).toBe("2026-01-01T00:59:30Z");
    });

    it("returns zero-filled canonical models for a missing snapshot", () => {
      expect(membershipDomainOverviewAsStats().total_memberships).toBe(0);
      expect(membershipDomainOverviewAsStats().by_role).toEqual([]);
      expect(membershipDomainOverviewAsFeed().total).toBe(0);
      expect(membershipDomainOverviewAsFeed().items).toEqual([]);
    });

    it("coerces negative, fractional and non-numeric counts defensively while keeping the decimal average", () => {
      const raw = {
        counts: {
          total_memberships: -3,
          total_organizations: 1.9,
          total_users: Number.NaN,
          average_memberships_per_user: "x",
        },
      } as unknown as MembershipDomainOverview;
      const stats = membershipDomainOverviewAsStats(raw);
      expect(stats.total_memberships).toBe(0);
      expect(stats.total_organizations).toBe(1);
      expect(stats.total_users).toBe(0);
      expect(stats.average_memberships_per_user).toBe(0);

      const decimal = {
        counts: { average_memberships_per_user: 2.75 },
      } as MembershipDomainOverview;
      expect(membershipDomainOverviewAsStats(decimal).average_memberships_per_user).toBe(2.75);
    });
  });

  describe("stat rows", () => {
    it("renders the canonical cards plus the bounded recent-page card", () => {
      const rows = membershipDomainOverviewStatRows(overview(), NOW);
      expect(rows).toHaveLength(5);
      expect(rows[0]).toMatchObject({ key: "memberships", label: "Memberships", value: "5" });
      expect(rows[1]).toMatchObject({ key: "organizations", value: "2" });
      expect(rows[4]).toMatchObject({ key: "recent", label: "Recent shown", value: "2" });
    });

    it("is fully zero-filled for a missing snapshot", () => {
      const rows = membershipDomainOverviewStatRows();
      expect(rows.slice(0, 3).map((row) => row.value)).toEqual(["0", "0", "0"]);
      expect(rows[4]?.value).toBe("0");
    });
  });

  describe("breakdown rows", () => {
    it("derives a complete zero-filled role distribution in canonical order", () => {
      const rows = membershipDomainOverviewRoleRows(overview());
      expect(rows.map((row) => row.role)).toEqual(["owner", "admin", "member", "viewer"]);
      expect(rows[0]).toMatchObject({ count: 2, percent: 40, tone: "accent" });
    });

    it("resolves friendly organization names with an id fallback and keeps backend ordering", () => {
      const rows = membershipDomainOverviewOrganizationRows(overview(), { [ORG_A]: "Aurora Labs" });
      expect(rows.map((row) => row.orgId)).toEqual([ORG_A, ORG_B]);
      expect(rows[0]?.label).toBe("Aurora Labs");
      expect(rows[1]?.label).toBe("22222222…");
      expect(rows[0]).toMatchObject({ count: 4, percent: 80 });
    });

    it("reports the shared per-user average with a zero-filled fallback", () => {
      expect(membershipDomainOverviewAverageLabel(overview())).toBe("2.5");
      expect(membershipDomainOverviewAverageLabel()).toBe("0");
    });
  });

  describe("recent membership rows", () => {
    it("reuses the feed row model for the bounded recent page", () => {
      const rows = membershipDomainOverviewRecentRows(overview(), NOW);
      expect(rows).toHaveLength(2);
      expect(rows[0]).toMatchObject({
        orgId: ORG_A,
        orgName: "Aurora Labs",
        orgHandle: "@aurora-labs",
        displayName: "Ada Lovelace",
        roleLabel: "Owner",
        relativeTime: "30 minutes ago",
      });
    });

    it("returns no rows for a missing snapshot", () => {
      expect(membershipDomainOverviewRecentRows()).toEqual([]);
    });
  });

  describe("states and labels", () => {
    it("detects populated, empty and missing snapshots", () => {
      expect(hasMembershipDomainOverviewData(overview())).toBe(true);
      expect(
        hasMembershipDomainOverviewData(
          overview({
            counts: {
              total_memberships: 0,
              total_organizations: 0,
              total_users: 0,
              average_memberships_per_user: 0,
            },
            by_role: [],
            by_organization: [],
            recent_memberships: [],
            newest_membership_at: null,
          }),
        ),
      ).toBe(false);
      expect(hasMembershipDomainOverviewData()).toBe(false);
      expect(hasMembershipDomainOverviewData(null)).toBe(false);
    });

    it("derives a one-line whole-scope summary", () => {
      expect(membershipDomainOverviewSummary(overview())).toBe("5 memberships · 2 orgs · 7 users");
      expect(membershipDomainOverviewSummary()).toBe("0 memberships · 0 orgs · 0 users");
    });

    it("formats the newest-member and generated-at footers and handles missing timestamps", () => {
      expect(membershipDomainOverviewNewestLabel(overview(), NOW)).toBe("30 minutes ago");
      expect(membershipDomainOverviewGeneratedAtLabel(overview(), NOW)).toBe("30 seconds ago");
      expect(
        membershipDomainOverviewGeneratedAtLabel(overview({ generated_at: "" }), NOW),
      ).toBe("");
      expect(membershipDomainOverviewNewestLabel(undefined, NOW)).toBe("");
      expect(membershipDomainOverviewGeneratedAtLabel(undefined, NOW)).toBe("");
    });

    it("provides scoped empty-state copy", () => {
      expect(membershipDomainOverviewEmptyDescription(false, false)).toContain("across the workspace");
      expect(membershipDomainOverviewEmptyDescription(true, false)).toContain("this organization");
      expect(membershipDomainOverviewEmptyDescription(false, true)).toContain("this role");
    });
  });
});
