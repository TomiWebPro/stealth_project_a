import { describe, expect, it } from "vitest";
import type { UserFeed, UserFeedItem } from "../../lib/types";
import {
  buildUserFeedOptions,
  userFeedAvatarInitial,
  userFeedDisplayName,
  userFeedEmptyDescription,
  userFeedGeneratedAtLabel,
  userFeedMembershipLabel,
  userFeedRows,
  userFeedSummary,
  USER_FEED_LIMITS,
} from "./userFeedHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");

const ada: UserFeedItem = {
  user_id: "11111111-1111-4111-8111-111111111111",
  email: "ada@studio.local",
  display_name: "Ada Lovelace",
  avatar_url: "https://example.test/ada.png",
  membership_count: 3,
  created_at: "2026-01-01T00:50:00Z",
};

const grace: UserFeedItem = {
  user_id: "22222222-2222-4222-8222-222222222222",
  email: "grace@studio.local",
  display_name: "",
  membership_count: 1,
  created_at: "2026-01-01T00:40:00Z",
};

const linus: UserFeedItem = {
  user_id: "33333333-3333-4333-8333-333333333333",
  email: "linus@studio.local",
  display_name: "  Linus  ",
  membership_count: 0,
  created_at: "",
};

const users: UserFeedItem[] = [ada, grace, linus];

const feed: UserFeed = {
  items: users,
  total: 9,
  generated_at: "2026-01-01T00:59:30Z",
};

describe("buildUserFeedOptions", () => {
  it("omits the org scope when unscoped and includes it otherwise", () => {
    expect(buildUserFeedOptions(undefined, 25)).toEqual({ limit: 25 });
    expect(buildUserFeedOptions("11111111-1111-4111-8111-111111111111", 10)).toEqual({
      orgId: "11111111-1111-4111-8111-111111111111",
      limit: 10,
    });
  });
});

describe("page-size constants", () => {
  it("offers three page sizes", () => {
    expect(USER_FEED_LIMITS).toEqual([10, 25, 50]);
  });
});

describe("userFeedDisplayName", () => {
  it("prefers the display name, then the email, then a placeholder", () => {
    expect(userFeedDisplayName(ada)).toBe("Ada Lovelace");
    expect(userFeedDisplayName(grace)).toBe("grace@studio.local");
    expect(userFeedDisplayName(undefined)).toBe("Unnamed account");
    expect(userFeedDisplayName({} as UserFeedItem)).toBe("Unnamed account");
  });
});

describe("userFeedAvatarInitial", () => {
  it("returns the uppercased first initial of a trimmed name", () => {
    expect(userFeedAvatarInitial("Ada Lovelace")).toBe("A");
    expect(userFeedAvatarInitial("  linus  ")).toBe("L");
    expect(userFeedAvatarInitial("")).toBe("?");
    expect(userFeedAvatarInitial(null)).toBe("?");
  });
});

describe("userFeedMembershipLabel", () => {
  it("pluralizes only for non-single counts and zero-fills invalid values", () => {
    expect(userFeedMembershipLabel(0)).toBe("0 memberships");
    expect(userFeedMembershipLabel(1)).toBe("1 membership");
    expect(userFeedMembershipLabel(3)).toBe("3 memberships");
    expect(userFeedMembershipLabel(Number.NaN)).toBe("0 memberships");
    expect(userFeedMembershipLabel(-2)).toBe("0 memberships");
  });
});

describe("userFeedRows", () => {
  it("maps canonical accounts to render-ready rows in wire order", () => {
    const rows = userFeedRows(feed, NOW);
    expect(rows.map((row) => row.key)).toEqual(users.map((user) => user.user_id));
    expect(rows[0]).toMatchObject({
      userId: ada.user_id,
      email: "ada@studio.local",
      displayName: "Ada Lovelace",
      avatarInitial: "A",
      hasAvatar: true,
      membershipCount: 3,
      membershipLabel: "3 memberships",
      createdAt: "2026-01-01T00:50:00Z",
      relativeTime: "10 minutes ago",
    });
    expect(rows[1]).toMatchObject({
      displayName: "grace@studio.local",
      avatarInitial: "G",
      hasAvatar: false,
      membershipLabel: "1 membership",
      relativeTime: "20 minutes ago",
    });
    expect(rows[2]).toMatchObject({
      displayName: "Linus",
      avatarInitial: "L",
      membershipLabel: "0 memberships",
      relativeTime: "—",
    });
  });

  it("returns no rows for an absent, empty or item-less feed", () => {
    expect(userFeedRows(undefined, NOW)).toEqual([]);
    expect(userFeedRows({ items: [], total: 0, generated_at: "" }, NOW)).toEqual([]);
    expect(userFeedRows({ total: 0, generated_at: "" }, NOW)).toEqual([]);
  });

  it("skips malformed items and collapses duplicate ids", () => {
    const rows = userFeedRows(
      {
        items: [
          { ...ada, email: "duplicate@studio.local" },
          { ...ada },
          { user_id: "", email: "bad@studio.local" } as UserFeedItem,
          null as unknown as UserFeedItem,
          {
            user_id: "44444444-4444-4444-8444-444444444444",
            email: "partial@studio.local",
            membership_count: Number.NaN,
            created_at: "bad-date",
          } as UserFeedItem,
        ],
        total: 5,
        generated_at: "",
      },
      NOW,
    );
    expect(rows).toHaveLength(2);
    expect(rows[0]?.userId).toBe(ada.user_id);
    expect(rows[1]).toMatchObject({
      email: "partial@studio.local",
      membershipLabel: "0 memberships",
      relativeTime: "bad-date",
    });
  });
});

describe("userFeedSummary", () => {
  it("derives a summary from rows and the untruncated total", () => {
    expect(userFeedSummary(userFeedRows(feed, NOW), feed.total)).toBe(
      "9 accounts · newest: Ada Lovelace",
    );
    expect(userFeedSummary(userFeedRows(feed, NOW).slice(0, 1))).toBe(
      "1 account · newest: Ada Lovelace",
    );
  });

  it("reports no accounts for an empty feed", () => {
    expect(userFeedSummary([])).toBe("No accounts");
    expect(userFeedSummary([], 9)).toBe("No accounts");
  });
});

describe("userFeedGeneratedAtLabel", () => {
  it("formats the generated-at timestamp or returns an empty label", () => {
    expect(userFeedGeneratedAtLabel(feed, NOW)).toBe("30 seconds ago");
    expect(userFeedGeneratedAtLabel(undefined, NOW)).toBe("");
    expect(userFeedGeneratedAtLabel({ total: 0, generated_at: "" }, NOW)).toBe("");
  });
});

describe("userFeedEmptyDescription", () => {
  it("returns scope-aware copy", () => {
    expect(userFeedEmptyDescription(true)).toContain("organization scope");
    expect(userFeedEmptyDescription(false)).not.toContain("organization");
  });
});
