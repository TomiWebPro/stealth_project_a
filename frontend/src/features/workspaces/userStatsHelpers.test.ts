import { describe, expect, it } from "vitest";
import type { UserStats } from "../../lib/types";
import {
  formatUserAverage,
  hasUserStatsData,
  shortUserOrgId,
  userAverageLabel,
  userOrganizationRows,
  userRoleRows,
  userStatsCards,
  userStatsGeneratedAtLabel,
  userStatsRelativeLabel,
} from "./userStatsHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");

const ORG_A = "11111111-1111-4111-8111-111111111111";
const ORG_B = "22222222-2222-4222-8222-222222222222";

const populated: UserStats = {
  total_users: 7,
  with_avatar: 4,
  total_memberships: 9,
  by_role: [
    { role: "owner", members: 2 },
    { role: "admin", members: 3 },
    { role: "member", members: 3 },
    { role: "viewer", members: 1 },
  ],
  by_organization: [
    { org_id: ORG_A, members: 6 },
    { org_id: ORG_B, members: 3 },
  ],
  average_memberships_per_user: 1.286,
  newest_user_at: "2026-01-01T00:30:00Z",
  generated_at: "2026-01-01T00:59:30Z",
};

const empty: UserStats = {
  total_users: 0,
  with_avatar: 0,
  total_memberships: 0,
  by_role: [
    { role: "owner", members: 0 },
    { role: "admin", members: 0 },
    { role: "member", members: 0 },
    { role: "viewer", members: 0 },
  ],
  by_organization: [],
  average_memberships_per_user: 0,
  newest_user_at: null,
  generated_at: "2026-01-01T00:00:00Z",
};

describe("user stats formatters", () => {
  it("formats per-user averages with safe fallbacks and up to three decimals", () => {
    expect(formatUserAverage(1.286)).toBe("1.286");
    expect(formatUserAverage(1.2345)).toBe("1.235");
    expect(formatUserAverage(0)).toBe("0");
    expect(formatUserAverage(-1)).toBe("—");
    expect(formatUserAverage(Number.NaN)).toBe("—");
    expect(formatUserAverage(undefined)).toBe("—");
    expect(formatUserAverage(null)).toBe("—");
  });

  it("shortens long ids and leaves short ones intact", () => {
    expect(shortUserOrgId(ORG_A)).toBe("11111111…");
    expect(shortUserOrgId("short")).toBe("short");
  });

  it("returns an empty relative label when a timestamp is missing", () => {
    expect(userStatsRelativeLabel(null, NOW)).toBe("");
    expect(userStatsRelativeLabel(undefined, NOW)).toBe("");
  });
});

describe("userStatsCards", () => {
  it("derives the four global identity cards from a populated snapshot", () => {
    const cards = userStatsCards(populated, NOW);
    expect(cards.map((card) => card.key)).toEqual(["users", "avatar", "memberships", "newest"]);
    expect(cards[0]?.value).toBe("7");
    expect(cards[1]?.value).toBe("4");
    expect(cards[2]?.value).toBe("9");
    expect(cards[3]?.value).toBe(userStatsRelativeLabel(populated.newest_user_at, NOW));
    expect(cards[3]?.value).not.toBe("—");
  });

  it("zero-fills a missing snapshot", () => {
    const cards = userStatsCards(undefined, NOW);
    expect(cards.every((card) => ["0", "—"].includes(card.value))).toBe(true);
    expect(cards[0]?.value).toBe("0");
    expect(cards[3]?.value).toBe("—");
  });

  it("uses a placeholder when the newest account is absent", () => {
    const cards = userStatsCards(empty, NOW);
    expect(cards[3]?.value).toBe("—");
  });
});

describe("userRoleRows", () => {
  it("always returns the four zero-filled canonical role buckets", () => {
    const rows = userRoleRows(empty);
    expect(rows.map((row) => row.role)).toEqual(["owner", "admin", "member", "viewer"]);
    expect(rows.every((row) => row.count === 0 && row.fraction === 0 && row.percent === 0)).toBe(true);
  });

  it("derives counts, shares and tones from a populated snapshot", () => {
    const rows = userRoleRows(populated);
    expect(rows.map((row) => row.count)).toEqual([2, 3, 3, 1]);
    const total = rows.reduce((sum, row) => sum + row.count, 0);
    expect(total).toBe(9);
    expect(rows.reduce((sum, row) => sum + row.percent, 0)).toBeGreaterThan(80);
    expect(rows.every((row) => row.fraction >= 0 && row.fraction <= 1)).toBe(true);
    expect(rows.find((row) => row.role === "owner")?.tone).toBe("accent");
  });

  it("tolerates missing and malformed role entries", () => {
    const rows = userRoleRows({ ...empty, by_role: [{ role: "owner", members: Number.NaN }] });
    expect(rows.every((row) => row.count === 0)).toBe(true);
    expect(userRoleRows(undefined).every((row) => row.count === 0)).toBe(true);
  });
});

describe("userOrganizationRows", () => {
  it("orders by descending member count then org id and resolves friendly names", () => {
    const rows = userOrganizationRows(populated, { [ORG_B]: "Beta Org" });
    expect(rows.map((row) => row.orgId)).toEqual([ORG_A, ORG_B]);
    expect(rows[0]?.label).toBe(shortUserOrgId(ORG_A));
    expect(rows[1]?.label).toBe("Beta Org");
    expect(rows[1]?.count).toBe(3);
    expect(rows[1]?.percent).toBe(Math.round((3 / 9) * 100));
  });

  it("falls back to short ids when no friendly name is available", () => {
    const rows = userOrganizationRows(populated);
    expect(rows.every((row) => row.label.includes("…"))).toBe(true);
  });

  it("returns no rows for an empty snapshot and clamps invalid counts", () => {
    expect(userOrganizationRows(empty)).toEqual([]);
    expect(userOrganizationRows(undefined)).toEqual([]);
    const rows = userOrganizationRows({
      ...empty,
      total_memberships: 2,
      by_organization: [{ org_id: ORG_A, members: Number.NaN }],
    });
    expect(rows).toEqual([]);
  });
});

describe("snapshot-level helpers", () => {
  it("detects populated vs empty snapshots", () => {
    expect(hasUserStatsData(populated)).toBe(true);
    expect(hasUserStatsData(empty)).toBe(false);
    expect(hasUserStatsData(undefined)).toBe(false);
    expect(hasUserStatsData({ ...empty, with_avatar: 1 })).toBe(true);
  });

  it("derives the average badge and generated-at footer", () => {
    expect(userAverageLabel(populated)).toBe("1.286");
    expect(userAverageLabel(empty)).toBe("0");
    expect(userAverageLabel(undefined)).toBe("—");
    expect(userStatsGeneratedAtLabel(populated, NOW)).toBe(
      userStatsRelativeLabel(populated.generated_at, NOW),
    );
    expect(userStatsGeneratedAtLabel(undefined, NOW)).toBe("");
  });
});
