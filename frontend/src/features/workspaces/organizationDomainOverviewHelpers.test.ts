import { describe, expect, it } from "vitest";
import type { OrganizationDomainOverview, OrganizationFeedItem } from "../../lib/types";
import {
  buildOrganizationDomainOverviewOptions,
  DEFAULT_ORGANIZATION_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasOrganizationDomainOverviewData,
  ORGANIZATION_DOMAIN_OVERVIEW_RECENT_LIMITS,
  organizationDomainOverviewAsFeed,
  organizationDomainOverviewAsStats,
  organizationDomainOverviewAverageLabel,
  organizationDomainOverviewEmptyDescription,
  organizationDomainOverviewGeneratedAtLabel,
  organizationDomainOverviewLimitChipLabel,
  organizationDomainOverviewMemberRows,
  organizationDomainOverviewNewestLabel,
  organizationDomainOverviewRecentRows,
  organizationDomainOverviewRoleRows,
  organizationDomainOverviewStatRows,
  organizationDomainOverviewSummary,
} from "./organizationDomainOverviewHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");

const ORG_A = "11111111-1111-4111-8111-111111111111";
const ORG_B = "22222222-2222-4222-8222-222222222222";

function org(overrides: Partial<OrganizationFeedItem> = {}): OrganizationFeedItem {
  return {
    org_id: ORG_A,
    name: "Aurora Labs",
    slug: "aurora-labs",
    member_count: 4,
    project_count: 2,
    created_at: "2026-01-01T00:30:00Z",
    ...overrides,
  };
}

function overview(overrides: Partial<OrganizationDomainOverview> = {}): OrganizationDomainOverview {
  return {
    counts: {
      total_organizations: 2,
      total_members: 5,
      total_users: 7,
      average_members_per_org: 2.5,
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
    recent_organizations: [org(), org({ org_id: ORG_B, name: "Beacon Studio", slug: "beacon" })],
    newest_org_at: "2026-01-01T00:30:00Z",
    generated_at: "2026-01-01T00:59:30Z",
    ...overrides,
  };
}

describe("organizationDomainOverviewHelpers", () => {
  describe("query options", () => {
    it("uses the router default limit", () => {
      expect(DEFAULT_ORGANIZATION_DOMAIN_OVERVIEW_RECENT_LIMIT).toBe(5);
      expect(ORGANIZATION_DOMAIN_OVERVIEW_RECENT_LIMITS).toEqual([5, 10, 25]);
    });

    it("omits an unset org scope and keeps a bounded recent limit", () => {
      expect(buildOrganizationDomainOverviewOptions(undefined, 10)).toEqual({ recentLimit: 10 });
      expect(buildOrganizationDomainOverviewOptions(ORG_A, 25)).toEqual({
        orgId: ORG_A,
        recentLimit: 25,
      });
    });

    it("labels recent-page chips", () => {
      expect(organizationDomainOverviewLimitChipLabel(25)).toBe("25");
    });
  });

  describe("canonical projections", () => {
    it("maps whole-scope counts and breakdowns onto OrganizationStats", () => {
      expect(organizationDomainOverviewAsStats(overview())).toEqual({
        total_organizations: 2,
        total_members: 5,
        total_users: 7,
        by_role: overview().by_role,
        by_organization: overview().by_organization,
        average_members_per_org: 2.5,
        newest_org_at: "2026-01-01T00:30:00Z",
        generated_at: "2026-01-01T00:59:30Z",
      });
    });

    it("uses the whole-scope organization total for the feed projection, not the page size", () => {
      const feed = organizationDomainOverviewAsFeed(overview());
      expect(feed.total).toBe(2);
      expect(feed.items).toHaveLength(2);
      expect(feed.generated_at).toBe("2026-01-01T00:59:30Z");
    });

    it("returns zero-filled canonical models for a missing snapshot", () => {
      expect(organizationDomainOverviewAsStats().total_organizations).toBe(0);
      expect(organizationDomainOverviewAsStats().by_role).toEqual([]);
      expect(organizationDomainOverviewAsFeed().total).toBe(0);
      expect(organizationDomainOverviewAsFeed().items).toEqual([]);
    });

    it("coerces negative, fractional and non-numeric counts defensively while keeping the decimal average", () => {
      const raw = {
        counts: {
          total_organizations: -3,
          total_members: 1.9,
          total_users: Number.NaN,
          average_members_per_org: "x",
        },
      } as unknown as OrganizationDomainOverview;
      const stats = organizationDomainOverviewAsStats(raw);
      expect(stats.total_organizations).toBe(0);
      expect(stats.total_members).toBe(1);
      expect(stats.total_users).toBe(0);
      expect(stats.average_members_per_org).toBe(0);

      const decimal = {
        counts: { average_members_per_org: 2.75 },
      } as OrganizationDomainOverview;
      expect(organizationDomainOverviewAsStats(decimal).average_members_per_org).toBe(2.75);
    });
  });

  describe("stat rows", () => {
    it("renders the canonical cards plus the bounded recent-page card", () => {
      const rows = organizationDomainOverviewStatRows(overview(), NOW);
      expect(rows).toHaveLength(5);
      expect(rows[0]).toMatchObject({ key: "organizations", label: "Organizations", value: "2" });
      expect(rows[1]).toMatchObject({ key: "members", value: "5" });
      expect(rows[4]).toMatchObject({ key: "recent", label: "Recent shown", value: "2" });
    });

    it("is fully zero-filled for a missing snapshot", () => {
      const rows = organizationDomainOverviewStatRows();
      expect(rows.slice(0, 3).map((row) => row.value)).toEqual(["0", "0", "0"]);
      expect(rows[4]?.value).toBe("0");
    });
  });

  describe("breakdown rows", () => {
    it("derives a complete zero-filled role distribution in canonical order", () => {
      const rows = organizationDomainOverviewRoleRows(overview());
      expect(rows.map((row) => row.role)).toEqual(["owner", "admin", "member", "viewer"]);
      expect(rows[0]).toMatchObject({ count: 2, percent: 40, tone: "accent" });
    });

    it("resolves friendly organization names with an id fallback and keeps backend ordering", () => {
      const rows = organizationDomainOverviewMemberRows(overview(), { [ORG_A]: "Aurora Labs" });
      expect(rows.map((row) => row.orgId)).toEqual([ORG_A, ORG_B]);
      expect(rows[0]?.label).toBe("Aurora Labs");
      expect(rows[1]?.label).toBe("22222222…");
      expect(rows[0]).toMatchObject({ count: 4, percent: 80 });
    });

    it("reports the shared per-org average with a zero-filled fallback", () => {
      expect(organizationDomainOverviewAverageLabel(overview())).toBe("2.5");
      expect(organizationDomainOverviewAverageLabel()).toBe("0");
    });
  });

  describe("recent organization rows", () => {
    it("reuses the feed row model for the bounded recent page", () => {
      const rows = organizationDomainOverviewRecentRows(overview(), NOW);
      expect(rows).toHaveLength(2);
      expect(rows[0]).toMatchObject({
        id: ORG_A,
        name: "Aurora Labs",
        slug: "aurora-labs",
        memberLabel: "4 members",
        projectLabel: "2 projects",
        relativeTime: "30 minutes ago",
      });
    });

    it("returns no rows for a missing snapshot", () => {
      expect(organizationDomainOverviewRecentRows()).toEqual([]);
    });
  });

  describe("states and labels", () => {
    it("detects populated, empty and missing snapshots", () => {
      expect(hasOrganizationDomainOverviewData(overview())).toBe(true);
      expect(
        hasOrganizationDomainOverviewData(
          overview({
            counts: {
              total_organizations: 0,
              total_members: 0,
              total_users: 0,
              average_members_per_org: 0,
            },
            by_role: [],
            by_organization: [],
            recent_organizations: [],
            newest_org_at: null,
          }),
        ),
      ).toBe(false);
      expect(hasOrganizationDomainOverviewData()).toBe(false);
      expect(hasOrganizationDomainOverviewData(null)).toBe(false);
    });

    it("derives a one-line whole-scope summary", () => {
      expect(organizationDomainOverviewSummary(overview())).toBe("2 orgs · 5 members · 7 users");
      expect(organizationDomainOverviewSummary()).toBe("0 orgs · 0 members · 0 users");
    });

    it("formats the newest-org and generated-at footers and handles missing timestamps", () => {
      expect(organizationDomainOverviewNewestLabel(overview(), NOW)).toBe("30 minutes ago");
      expect(organizationDomainOverviewGeneratedAtLabel(overview(), NOW)).toBe("30 seconds ago");
      expect(
        organizationDomainOverviewGeneratedAtLabel(overview({ generated_at: "" }), NOW),
      ).toBe("");
      expect(organizationDomainOverviewNewestLabel(undefined, NOW)).toBe("");
      expect(organizationDomainOverviewGeneratedAtLabel(undefined, NOW)).toBe("");
    });

    it("provides scoped empty-state copy", () => {
      expect(organizationDomainOverviewEmptyDescription(false)).toContain("across the workspace");
      expect(organizationDomainOverviewEmptyDescription(true)).toContain("this organization");
    });
  });
});
