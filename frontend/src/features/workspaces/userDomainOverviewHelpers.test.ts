import { describe, expect, it } from "vitest";
import type { UserDomainOverview, UserFeedItem } from "../../lib/types";
import {
  buildUserDomainOverviewOptions,
  DEFAULT_USER_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasUserDomainOverviewData,
  USER_DOMAIN_OVERVIEW_RECENT_LIMITS,
  userDomainOverviewAsFeed,
  userDomainOverviewAsStats,
  userDomainOverviewAverageLabel,
  userDomainOverviewEmptyDescription,
  userDomainOverviewGeneratedAtLabel,
  userDomainOverviewLimitChipLabel,
  userDomainOverviewNewestLabel,
  userDomainOverviewOrganizationRows,
  userDomainOverviewRecentRows,
  userDomainOverviewRoleRows,
  userDomainOverviewStatRows,
  userDomainOverviewSummary,
} from "./userDomainOverviewHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");

const USER_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const USER_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const ORG_A = "11111111-1111-4111-8111-111111111111";
const ORG_B = "22222222-2222-4222-8222-222222222222";

function account(overrides: Partial<UserFeedItem> = {}): UserFeedItem {
  return {
    user_id: USER_A,
    email: "ada@example.com",
    display_name: "Ada Lovelace",
    avatar_url: "https://example.com/ada.png",
    membership_count: 3,
    created_at: "2026-01-01T00:30:00Z",
    ...overrides,
  };
}

function overview(overrides: Partial<UserDomainOverview> = {}): UserDomainOverview {
  return {
    counts: {
      total_users: 5,
      with_avatar: 3,
      total_memberships: 9,
      average_memberships_per_user: 1.8,
    },
    by_role: [
      { role: "owner", members: 2 },
      { role: "admin", members: 2 },
      { role: "member", members: 4 },
      { role: "viewer", members: 1 },
    ],
    by_organization: [
      { org_id: ORG_A, members: 6 },
      { org_id: ORG_B, members: 3 },
    ],
    recent_users: [
      account(),
      account({
        user_id: USER_B,
        email: "grace@example.com",
        display_name: "Grace Hopper",
        avatar_url: null,
        membership_count: 1,
        created_at: "2026-01-01T00:20:00Z",
      }),
    ],
    newest_user_at: "2026-01-01T00:30:00Z",
    generated_at: "2026-01-01T00:59:30Z",
    ...overrides,
  };
}

describe("userDomainOverviewHelpers", () => {
  describe("query options", () => {
    it("uses the router default limit and chip set", () => {
      expect(DEFAULT_USER_DOMAIN_OVERVIEW_RECENT_LIMIT).toBe(5);
      expect(USER_DOMAIN_OVERVIEW_RECENT_LIMITS).toEqual([5, 10, 25]);
    });

    it("omits an unset org scope and keeps a bounded recent limit", () => {
      expect(buildUserDomainOverviewOptions(undefined, 10)).toEqual({ recentLimit: 10 });
      expect(buildUserDomainOverviewOptions(ORG_A, 25)).toEqual({
        orgId: ORG_A,
        recentLimit: 25,
      });
    });

    it("labels recent-page chips", () => {
      expect(userDomainOverviewLimitChipLabel(25)).toBe("25");
      expect(userDomainOverviewLimitChipLabel(5)).toBe("5");
    });
  });

  describe("canonical projections", () => {
    it("maps whole-scope counts and breakdowns onto UserStats", () => {
      expect(userDomainOverviewAsStats(overview())).toEqual({
        total_users: 5,
        with_avatar: 3,
        total_memberships: 9,
        by_role: overview().by_role,
        by_organization: overview().by_organization,
        average_memberships_per_user: 1.8,
        newest_user_at: "2026-01-01T00:30:00Z",
        generated_at: "2026-01-01T00:59:30Z",
      });
    });

    it("uses the whole-scope user total for the feed projection, not the page size", () => {
      const feed = userDomainOverviewAsFeed(overview());
      expect(feed.total).toBe(5);
      expect(feed.items).toHaveLength(2);
      expect(feed.generated_at).toBe("2026-01-01T00:59:30Z");
    });

    it("returns zero-filled canonical models for a missing snapshot", () => {
      expect(userDomainOverviewAsStats().total_users).toBe(0);
      expect(userDomainOverviewAsStats().by_role).toEqual([]);
      expect(userDomainOverviewAsStats().by_organization).toEqual([]);
      expect(userDomainOverviewAsFeed().total).toBe(0);
      expect(userDomainOverviewAsFeed().items).toEqual([]);
      expect(userDomainOverviewAsStats(null).generated_at).toBe("");
    });

    it("coerces negative, fractional and non-numeric counts defensively while keeping the decimal average", () => {
      const raw = {
        counts: {
          total_users: -3,
          with_avatar: 1.9,
          total_memberships: Number.NaN,
          average_memberships_per_user: "x",
        },
      } as unknown as UserDomainOverview;
      const stats = userDomainOverviewAsStats(raw);
      expect(stats.total_users).toBe(0);
      expect(stats.with_avatar).toBe(1);
      expect(stats.total_memberships).toBe(0);
      expect(stats.average_memberships_per_user).toBe(0);
    });
  });

  describe("stat rows", () => {
    it("combines the canonical stat cards with a recent-page count", () => {
      const rows = userDomainOverviewStatRows(overview(), NOW);
      expect(rows).toHaveLength(5);
      expect(rows.map((row) => row.key)).toEqual([
        "users",
        "avatar",
        "memberships",
        "newest",
        "recent",
      ]);
      expect(rows[0]?.value).toBe("5");
      expect(rows[3]?.value).toBe("30 minutes ago");
      expect(rows[4]).toMatchObject({ value: "2", hint: "Accounts in this page" });
    });

    it("zero-fills stat rows for a missing snapshot", () => {
      const rows = userDomainOverviewStatRows(undefined, NOW);
      expect(rows[0]?.value).toBe("0");
      expect(rows[4]?.value).toBe("0");
    });
  });

  describe("role and organization distributions", () => {
    it("returns a zero-filled canonical four-role distribution", () => {
      const rows = userDomainOverviewRoleRows(overview());
      expect(rows.map((row) => row.role)).toEqual(["owner", "admin", "member", "viewer"]);
      expect(rows.map((row) => row.count)).toEqual([2, 2, 4, 1]);
      expect(rows.reduce((sum, row) => sum + row.count, 0)).toBe(9);
      for (const row of rows) {
        expect(row.percent).toBeGreaterThanOrEqual(0);
        expect(row.percent).toBeLessThanOrEqual(100);
      }
    });

    it("resolves friendly org names with a short-id fallback and keeps backend order", () => {
      const rows = userDomainOverviewOrganizationRows(overview(), {
        [ORG_B]: "Beacon Studio",
      });
      expect(rows.map((row) => row.label)).toEqual(["11111111…", "Beacon Studio"]);
      expect(rows.map((row) => row.count)).toEqual([6, 3]);
      expect(rows[0]?.orgId).toBe(ORG_A);
    });

    it("returns no org rows for a missing snapshot", () => {
      expect(userDomainOverviewOrganizationRows()).toEqual([]);
    });
  });

  describe("recent accounts", () => {
    it("maps the bounded page to render-ready rows, newest first", () => {
      const rows = userDomainOverviewRecentRows(overview(), NOW);
      expect(rows).toHaveLength(2);
      expect(rows[0]).toMatchObject({
        userId: USER_A,
        displayName: "Ada Lovelace",
        avatarInitial: "A",
        hasAvatar: true,
        membershipLabel: "3 memberships",
        relativeTime: "30 minutes ago",
      });
      expect(rows[1]).toMatchObject({
        userId: USER_B,
        displayName: "Grace Hopper",
        avatarInitial: "G",
        hasAvatar: false,
        membershipLabel: "1 membership",
      });
    });

    it("skips malformed ids and collapses duplicates so React keys stay stable", () => {
      const rows = userDomainOverviewRecentRows(
        overview({
          recent_users: [
            account(),
            account(),
            { ...account(), user_id: "" },
          ],
        }),
        NOW,
      );
      expect(rows).toHaveLength(1);
      expect(rows[0]?.userId).toBe(USER_A);
    });

    it("returns no rows for a missing snapshot", () => {
      expect(userDomainOverviewRecentRows()).toEqual([]);
    });
  });

  describe("labels, emptiness and copy", () => {
    it("formats the average and recency labels", () => {
      expect(userDomainOverviewAverageLabel(overview())).toBe("1.8");
      expect(userDomainOverviewAverageLabel()).toBe("0");
      expect(userDomainOverviewNewestLabel(overview(), NOW)).toBe("30 minutes ago");
      expect(userDomainOverviewNewestLabel()).toBe("");
      expect(userDomainOverviewGeneratedAtLabel(overview(), NOW)).toBe("30 seconds ago");
      expect(userDomainOverviewGeneratedAtLabel()).toBe("");
    });

    it("derives a one-line summary from whole-scope counters", () => {
      expect(userDomainOverviewSummary(overview())).toBe("5 users · 9 memberships · 3 avatars");
      expect(userDomainOverviewSummary()).toBe("0 users · 0 memberships · 0 avatars");
    });

    it("detects missing, empty and populated snapshots", () => {
      expect(hasUserDomainOverviewData(overview())).toBe(true);
      expect(hasUserDomainOverviewData()).toBe(false);
      expect(hasUserDomainOverviewData(null)).toBe(false);
      expect(hasUserDomainOverviewData({ ...overview(), counts: { total_users: 0, with_avatar: 0, total_memberships: 0 } })).toBe(false);
      expect(hasUserDomainOverviewData({ ...overview(), counts: { total_users: 1, with_avatar: 0, total_memberships: 0 } })).toBe(true);
    });

    it("provides scope-aware empty copy", () => {
      expect(userDomainOverviewEmptyDescription(true)).toContain("organization");
      expect(userDomainOverviewEmptyDescription(false)).toContain("Accounts and memberships");
    });
  });
});
