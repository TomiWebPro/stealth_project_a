import { describe, expect, it } from "vitest";
import type { MembershipStats } from "../../lib/types";
import {
  formatMembershipAverage,
  hasMembershipStatsData,
  membershipAverageLabel,
  membershipOrganizationRows,
  membershipRoleRows,
  membershipStatsCards,
  membershipStatsGeneratedAtLabel,
  membershipStatsRelativeLabel,
  shortMembershipOrgId,
} from "./membershipStatsHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");

const ORG_A = "11111111-1111-4111-8111-111111111111";
const ORG_B = "22222222-2222-4222-8222-222222222222";

const populated: MembershipStats = {
  total_memberships: 9,
  total_organizations: 2,
  total_users: 7,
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
  newest_membership_at: "2026-01-01T00:30:00Z",
  generated_at: "2026-01-01T00:59:30Z",
};

const empty: MembershipStats = {
  total_memberships: 0,
  total_organizations: 0,
  total_users: 0,
  by_role: [
    { role: "owner", members: 0 },
    { role: "admin", members: 0 },
    { role: "member", members: 0 },
    { role: "viewer", members: 0 },
  ],
  by_organization: [],
  average_memberships_per_user: 0,
  newest_membership_at: null,
  generated_at: "2026-01-01T00:00:00Z",
};

describe("membership stats formatters", () => {
  it("formats per-user averages with safe fallbacks and up to three decimals", () => {
    expect(formatMembershipAverage(1.286)).toBe("1.286");
    expect(formatMembershipAverage(1.2345)).toBe("1.235");
    expect(formatMembershipAverage(0)).toBe("0");
    expect(formatMembershipAverage(-1)).toBe("—");
    expect(formatMembershipAverage(Number.NaN)).toBe("—");
    expect(formatMembershipAverage(undefined)).toBe("—");
    expect(formatMembershipAverage(null)).toBe("—");
  });

  it("shortens long ids and leaves short ones intact", () => {
    expect(shortMembershipOrgId(ORG_A)).toBe("11111111…");
    expect(shortMembershipOrgId("short")).toBe("short");
  });

  it("returns an empty relative label when a timestamp is missing", () => {
    expect(membershipStatsRelativeLabel(null, NOW)).toBe("");
    expect(membershipStatsRelativeLabel(undefined, NOW)).toBe("");
  });
});

describe("membershipStatsCards", () => {
  it("derives the four headline cards from a populated snapshot", () => {
    const cards = membershipStatsCards(populated, NOW);
    expect(cards.map((card) => card.key)).toEqual([
      "memberships",
      "organizations",
      "users",
      "newest",
    ]);
    expect(cards[0]?.value).toBe("9");
    expect(cards[1]?.value).toBe("2");
    expect(cards[2]?.value).toBe("7");
    expect(cards[3]?.value).toBe(
      membershipStatsRelativeLabel(populated.newest_membership_at, NOW),
    );
    expect(cards[3]?.value).not.toBe("—");
  });

  it("zero-fills a missing snapshot", () => {
    const cards = membershipStatsCards(undefined, NOW);
    expect(cards.slice(0, 3).every((card) => card.value === "0")).toBe(true);
    expect(cards[3]?.value).toBe("—");
  });

  it("uses a placeholder when the newest membership is absent", () => {
    const cards = membershipStatsCards(empty, NOW);
    expect(cards[3]?.value).toBe("—");
  });
});

describe("membershipRoleRows", () => {
  it("always returns the four zero-filled canonical role buckets", () => {
    const rows = membershipRoleRows(empty);
    expect(rows.map((row) => row.role)).toEqual(["owner", "admin", "member", "viewer"]);
    expect(rows.every((row) => row.count === 0 && row.fraction === 0 && row.percent === 0)).toBe(
      true,
    );
  });

  it("derives counts, shares and tones from a populated snapshot", () => {
    const rows = membershipRoleRows(populated);
    expect(rows.map((row) => row.count)).toEqual([2, 3, 3, 1]);
    const total = rows.reduce((sum, row) => sum + row.count, 0);
    expect(total).toBe(9);
    expect(rows.reduce((sum, row) => sum + row.percent, 0)).toBeGreaterThan(80);
    expect(rows.every((row) => row.fraction >= 0 && row.fraction <= 1)).toBe(true);
    expect(rows.find((row) => row.role === "owner")?.tone).toBe("accent");
  });

  it("tolerates missing and malformed role entries", () => {
    const rows = membershipRoleRows({ ...empty, by_role: [{ role: "owner", members: Number.NaN }] });
    expect(rows.every((row) => row.count === 0)).toBe(true);
    expect(membershipRoleRows(undefined).every((row) => row.count === 0)).toBe(true);
  });
});

describe("membershipOrganizationRows", () => {
  it("orders by descending member count then org id and resolves friendly names", () => {
    const rows = membershipOrganizationRows(populated, { [ORG_B]: "Beta Org" });
    expect(rows.map((row) => row.orgId)).toEqual([ORG_A, ORG_B]);
    expect(rows[0]?.label).toBe(shortMembershipOrgId(ORG_A));
    expect(rows[1]?.label).toBe("Beta Org");
    expect(rows[1]?.count).toBe(3);
    expect(rows[1]?.percent).toBe(Math.round((3 / 9) * 100));
  });

  it("falls back to short ids when no friendly name is available", () => {
    const rows = membershipOrganizationRows(populated);
    expect(rows.every((row) => row.label.includes("…"))).toBe(true);
  });

  it("returns no rows for an empty snapshot and clamps invalid counts", () => {
    expect(membershipOrganizationRows(empty)).toEqual([]);
    expect(membershipOrganizationRows(undefined)).toEqual([]);
    const rows = membershipOrganizationRows({
      ...empty,
      total_memberships: 2,
      by_organization: [{ org_id: ORG_A, members: Number.NaN }],
    });
    expect(rows).toEqual([]);
  });
});

describe("snapshot-level helpers", () => {
  it("detects populated vs empty snapshots", () => {
    expect(hasMembershipStatsData(populated)).toBe(true);
    expect(hasMembershipStatsData(empty)).toBe(false);
    expect(hasMembershipStatsData(undefined)).toBe(false);
    expect(hasMembershipStatsData({ ...empty, total_memberships: 1 })).toBe(true);
  });

  it("derives the average badge and generated-at footer", () => {
    expect(membershipAverageLabel(populated)).toBe("1.286");
    expect(membershipAverageLabel(empty)).toBe("0");
    expect(membershipAverageLabel(undefined)).toBe("—");
    expect(membershipStatsGeneratedAtLabel(populated, NOW)).toBe(
      membershipStatsRelativeLabel(populated.generated_at, NOW),
    );
    expect(membershipStatsGeneratedAtLabel(undefined, NOW)).toBe("");
  });
});
