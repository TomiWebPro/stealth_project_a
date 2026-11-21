import { describe, expect, it } from "vitest";
import type { MembershipFeed, MembershipFeedItem } from "../../lib/types";
import {
  buildMembershipFeedOptions,
  membershipFeedAvatarInitial,
  membershipFeedDisplayName,
  membershipFeedEmptyDescription,
  membershipFeedGeneratedAtLabel,
  membershipFeedJoinedLabel,
  membershipFeedOrgName,
  membershipFeedRole,
  membershipFeedRoleFilterLabel,
  membershipFeedRows,
  membershipFeedSummary,
  MEMBERSHIP_FEED_LIMITS,
  MEMBERSHIP_FEED_ROLES,
} from "./membershipFeedHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");

const ada: MembershipFeedItem = {
  org_id: "aaaaaaaa-1111-4111-8111-111111111111",
  org_name: "Studio Org",
  org_slug: "studio-org",
  user_id: "11111111-1111-4111-8111-111111111111",
  email: "ada@studio.local",
  display_name: "Ada Lovelace",
  avatar_url: "https://example.test/ada.png",
  role: "owner",
  joined_at: "2026-01-01T00:50:00Z",
};

const grace: MembershipFeedItem = {
  org_id: "bbbbbbbb-2222-4222-8222-222222222222",
  org_name: "",
  org_slug: "",
  user_id: "22222222-2222-4222-8222-222222222222",
  email: "grace@studio.local",
  display_name: "",
  avatar_url: null,
  role: "admin",
  joined_at: "2026-01-01T00:40:00Z",
};

const linus: MembershipFeedItem = {
  org_id: "aaaaaaaa-1111-4111-8111-111111111111",
  org_name: "Studio Org",
  org_slug: "studio-org",
  user_id: "33333333-3333-4333-8333-333333333333",
  email: "linus@studio.local",
  display_name: "  Linus  ",
  role: "viewer",
  joined_at: "",
};

const items = [ada, grace, linus];
const feed: MembershipFeed = {
  items,
  total: 9,
  generated_at: "2026-01-01T00:59:30Z",
};

describe("buildMembershipFeedOptions", () => {
  it("omits scopes that are not set and includes those that are", () => {
    expect(buildMembershipFeedOptions(undefined, undefined, 25)).toEqual({ limit: 25 });
    expect(
      buildMembershipFeedOptions(ada.org_id, "owner", 10),
    ).toEqual({ orgId: ada.org_id, role: "owner", limit: 10 });
  });
});

describe("page-size and role constants", () => {
  it("offers three page sizes", () => {
    expect(MEMBERSHIP_FEED_LIMITS).toEqual([10, 25, 50]);
  });

  it("offers an all-roles sentinel followed by the canonical member roles", () => {
    expect(MEMBERSHIP_FEED_ROLES).toEqual([undefined, "owner", "admin", "member", "viewer"]);
  });
});

describe("membershipFeedDisplayName", () => {
  it("prefers the display name, then the email, then a placeholder", () => {
    expect(membershipFeedDisplayName(ada)).toBe("Ada Lovelace");
    expect(membershipFeedDisplayName(grace)).toBe("grace@studio.local");
    expect(membershipFeedDisplayName(undefined)).toBe("Unnamed member");
    expect(membershipFeedDisplayName({} as MembershipFeedItem)).toBe("Unnamed member");
  });
});

describe("membershipFeedOrgName", () => {
  it("uses the org name or a stable fallback", () => {
    expect(membershipFeedOrgName(ada)).toBe("Studio Org");
    expect(membershipFeedOrgName(grace)).toBe("Unknown organization");
    expect(membershipFeedOrgName(undefined)).toBe("Unknown organization");
  });
});

describe("membershipFeedAvatarInitial", () => {
  it("returns the uppercased first initial of a trimmed name", () => {
    expect(membershipFeedAvatarInitial("Ada Lovelace")).toBe("A");
    expect(membershipFeedAvatarInitial("  linus  ")).toBe("L");
    expect(membershipFeedAvatarInitial("")).toBe("?");
    expect(membershipFeedAvatarInitial(null)).toBe("?");
  });
});

describe("membershipFeedRole", () => {
  it("maps canonical roles to labels and tones", () => {
    expect(membershipFeedRole("owner")).toEqual({ label: "Owner", tone: "accent" });
    expect(membershipFeedRole("admin")).toEqual({ label: "Admin", tone: "info" });
    expect(membershipFeedRole("member")).toEqual({ label: "Member", tone: "success" });
    expect(membershipFeedRole("viewer")).toEqual({ label: "Viewer", tone: "neutral" });
  });

  it("falls back for missing or unexpected roles", () => {
    expect(membershipFeedRole(undefined)).toEqual({ label: "Unknown", tone: "neutral" });
    expect(membershipFeedRole("wizard" as "owner")).toEqual({ label: "wizard", tone: "neutral" });
  });
});

describe("membershipFeedRoleFilterLabel", () => {
  it("labels the sentinel and each role", () => {
    expect(membershipFeedRoleFilterLabel(undefined)).toBe("All roles");
    expect(membershipFeedRoleFilterLabel("owner")).toBe("Owner");
  });
});

describe("membershipFeedJoinedLabel", () => {
  it("formats a joined timestamp or returns a placeholder", () => {
    expect(membershipFeedJoinedLabel("2026-01-01T00:50:00Z", NOW)).toBe("10 minutes ago");
    expect(membershipFeedJoinedLabel("", NOW)).toBe("—");
    expect(membershipFeedJoinedLabel(undefined, NOW)).toBe("—");
  });
});

describe("membershipFeedRows", () => {
  it("maps canonical memberships to render-ready rows in wire order", () => {
    const rows = membershipFeedRows(feed, NOW);
    expect(rows.map((row) => row.key)).toEqual(items.map((item) => `${item.org_id}:${item.user_id}`));
    expect(rows[0]).toMatchObject({
      orgId: ada.org_id,
      orgName: "Studio Org",
      orgSlug: "studio-org",
      orgHandle: "@studio-org",
      userId: ada.user_id,
      email: "ada@studio.local",
      displayName: "Ada Lovelace",
      avatarInitial: "A",
      hasAvatar: true,
      roleLabel: "Owner",
      roleTone: "accent",
      joinedAt: "2026-01-01T00:50:00Z",
      relativeTime: "10 minutes ago",
    });
    expect(rows[1]).toMatchObject({
      orgName: "Unknown organization",
      orgHandle: "",
      displayName: "grace@studio.local",
      avatarInitial: "G",
      hasAvatar: false,
      roleLabel: "Admin",
      relativeTime: "20 minutes ago",
    });
    expect(rows[2]).toMatchObject({
      displayName: "Linus",
      roleLabel: "Viewer",
      relativeTime: "—",
    });
  });

  it("returns no rows for an absent, empty or item-less feed", () => {
    expect(membershipFeedRows(undefined, NOW)).toEqual([]);
    expect(membershipFeedRows({ items: [], total: 0, generated_at: "" }, NOW)).toEqual([]);
    expect(membershipFeedRows({ total: 0, generated_at: "" }, NOW)).toEqual([]);
  });

  it("skips malformed items and collapses duplicate org+user pairs", () => {
    const rows = membershipFeedRows(
      {
        items: [
          { ...ada },
          { ...ada },
          { ...ada, user_id: "" },
          { ...grace },
          { ...grace, org_id: "" },
          null as unknown as MembershipFeedItem,
        ],
        total: 5,
        generated_at: "",
      },
      NOW,
    );
    expect(rows).toHaveLength(2);
    expect(rows[0]?.email).toBe("ada@studio.local");
    expect(rows[1]?.email).toBe("grace@studio.local");
  });
});

describe("membershipFeedSummary", () => {
  it("derives a summary from rows and the untruncated total", () => {
    expect(membershipFeedSummary(membershipFeedRows(feed, NOW), feed.total)).toBe(
      "9 memberships · newest: Ada Lovelace",
    );
    expect(membershipFeedSummary(membershipFeedRows(feed, NOW).slice(0, 1))).toBe(
      "1 membership · newest: Ada Lovelace",
    );
  });

  it("reports no memberships for an empty feed", () => {
    expect(membershipFeedSummary([])).toBe("No memberships");
    expect(membershipFeedSummary([], 9)).toBe("No memberships");
  });
});

describe("membershipFeedGeneratedAtLabel", () => {
  it("formats the generated-at timestamp or returns an empty label", () => {
    expect(membershipFeedGeneratedAtLabel(feed, NOW)).toBe("30 seconds ago");
    expect(membershipFeedGeneratedAtLabel(undefined, NOW)).toBe("");
    expect(membershipFeedGeneratedAtLabel({ total: 0, generated_at: "" }, NOW)).toBe("");
  });
});

describe("membershipFeedEmptyDescription", () => {
  it("returns scope-aware copy", () => {
    expect(membershipFeedEmptyDescription(true)).toContain("organization or role scope");
    expect(membershipFeedEmptyDescription(false)).not.toContain("organization or role");
  });
});
