import { describe, expect, it } from "vitest";

import { deriveCollaborationFeed } from "./collaborationFeed";
import { deriveCollaborationStats } from "./collaborationStats";
import {
  DEFAULT_COLLABORATION_DOMAIN_OVERVIEW_RECENT_LIMIT,
  deriveCollaborationDomainOverview,
  collaborationDomainOverviewQueryParams,
  validateCollaborationDomainOverviewArgs,
} from "./collaborationDomainOverview";
import type { Comment, Presence, PresenceState, Project } from "./types";

const NOW = "2026-03-18T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const U1 = "0b5c1e2a-0000-4000-8000-0000000000aa";
const U2 = "0b5c1e2a-0000-4000-8000-0000000000bb";
const U3 = "0b5c1e2a-0000-4000-8000-0000000000cc";
const CREATOR = "0b5c1e2a-0000-4000-8000-0000000000aa";
const C1 = "0b5c1e2a-6200-4000-8000-000000000001";
const C2 = "0b5c1e2a-6200-4000-8000-000000000002";
const C3 = "0b5c1e2a-6200-4000-8000-000000000003";
const C4 = "0b5c1e2a-6200-4000-8000-000000000004";

const PROJECTS: readonly Project[] = [
  { id: P1, name: "Moonshot", org_id: "org", created_by: CREATOR, created_at: NOW, updated_at: NOW },
  { id: P2, name: "Brand Film", org_id: "org", created_by: CREATOR, created_at: NOW, updated_at: NOW },
];

function presence(
  userId: string,
  projectId: string,
  state: PresenceState,
  lastSeenAt: string,
): Presence {
  return { user_id: userId, project_id: projectId, state, last_seen_at: lastSeenAt };
}

function comment(
  id: string,
  projectId: string,
  authorId: string,
  createdAt: string,
): Comment {
  return {
    id,
    project_id: projectId,
    asset_id: null,
    author_id: authorId,
    body: "note",
    created_at: createdAt,
  };
}

const PRESENCES: readonly Presence[] = [
  presence(U1, P1, "online", "2026-03-18T09:00:00.000Z"),
  presence(U2, P1, "away", NOW),
  presence(U3, P2, "offline", "2026-03-18T08:00:00.000Z"),
];

const COMMENTS: readonly Comment[] = [
  comment(C1, P1, U1, "2026-03-18T07:00:00.000Z"),
  comment(C2, P2, U3, NOW),
  comment(C3, P1, U2, "2026-03-18T06:00:00.000Z"),
  comment(C4, P1, U1, "2026-03-18T05:00:00.000Z"),
];

describe("deriveCollaborationDomainOverview", () => {
  it("returns a zero-filled snapshot when both collections are empty", () => {
    const overview = deriveCollaborationDomainOverview([], [], PROJECTS, NOW);

    expect(overview.counts).toEqual({
      total_presence: 0,
      total_comments: 0,
      total_participants: 0,
    });
    expect(overview.by_state).toEqual(deriveCollaborationStats([], [], NOW).by_state);
    expect(overview.by_project).toEqual([]);
    expect(overview.recent_signals).toEqual([]);
    expect(overview.newest_presence_at).toBeNull();
    expect(overview.newest_comment_at).toBeNull();
    expect(overview.generated_at).toBe(NOW);
  });

  it("reuses the stats and feed projections so the views cannot drift", () => {
    const overview = deriveCollaborationDomainOverview(PRESENCES, COMMENTS, PROJECTS, NOW);
    const stats = deriveCollaborationStats(PRESENCES, COMMENTS, NOW);
    const feed = deriveCollaborationFeed(PRESENCES, COMMENTS, PROJECTS, NOW, {
      limit: DEFAULT_COLLABORATION_DOMAIN_OVERVIEW_RECENT_LIMIT,
    });

    expect(overview.counts).toEqual({
      total_presence: stats.total_presence,
      total_comments: stats.total_comments,
      total_participants: stats.total_participants,
    });
    expect(overview.by_state).toEqual(stats.by_state);
    expect(overview.by_project).toEqual(stats.by_project);
    expect(overview.recent_signals).toEqual(feed.items);
    expect(overview.newest_presence_at).toBe(stats.newest_presence_at);
    expect(overview.newest_comment_at).toBe(stats.newest_comment_at);
    expect(overview.generated_at).toBe(NOW);
    expect(overview.counts.total_presence).toBe(3);
    expect(overview.counts.total_comments).toBe(4);
    expect(overview.counts.total_participants).toBe(3);
    // The newest signal is the NOW comment in P2 (ties broken by signal id).
    expect(overview.recent_signals?.[0]?.occurred_at).toBe(NOW);
  });

  it("bounds only the recent page while counts, breakdowns and recency stay whole-scope", () => {
    const whole = deriveCollaborationDomainOverview(PRESENCES, COMMENTS, PROJECTS, NOW);
    const limited = deriveCollaborationDomainOverview(PRESENCES, COMMENTS, PROJECTS, NOW, {
      recentLimit: 1,
    });

    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_state).toEqual(whole.by_state);
    expect(limited.by_project).toEqual(whole.by_project);
    expect(limited.newest_presence_at).toBe(whole.newest_presence_at);
    expect(limited.newest_comment_at).toBe(whole.newest_comment_at);
    expect(limited.recent_signals).toEqual(whole.recent_signals?.slice(0, 1));
  });

  it("scopes the whole snapshot by project and zero-fills empty scopes", () => {
    const scoped = deriveCollaborationDomainOverview(PRESENCES, COMMENTS, PROJECTS, NOW, {
      projectId: P2,
    });
    const stats = deriveCollaborationStats(PRESENCES, COMMENTS, NOW, { projectId: P2 });

    expect(scoped.counts).toEqual({
      total_presence: stats.total_presence,
      total_comments: stats.total_comments,
      total_participants: stats.total_participants,
    });
    expect(scoped.by_state).toEqual(stats.by_state);
    expect(scoped.by_project).toEqual(stats.by_project);
    expect(scoped.recent_signals?.every((item) => item.project_id === P2)).toBe(true);
    expect(scoped.recent_signals).toHaveLength(2);

    const empty = deriveCollaborationDomainOverview(PRESENCES, COMMENTS, PROJECTS, NOW, {
      projectId: "00000000-0000-4000-8000-000000000000",
    });
    expect(empty.counts.total_presence).toBe(0);
    expect(empty.counts.total_comments).toBe(0);
    expect(empty.recent_signals).toEqual([]);
    expect(empty.newest_presence_at).toBeNull();
    expect(empty.newest_comment_at).toBeNull();
    expect(empty.by_state?.every((entry) => entry.count === 0)).toBe(true);
  });
});

describe("validateCollaborationDomainOverviewArgs", () => {
  it("accepts absent options and valid scope/page bounds", () => {
    expect(() => validateCollaborationDomainOverviewArgs()).not.toThrow();
    expect(() =>
      validateCollaborationDomainOverviewArgs({ projectId: P1, recentLimit: 50 }),
    ).not.toThrow();
  });

  it("shares the canonical 422 envelope for a malformed project id", () => {
    try {
      validateCollaborationDomainOverviewArgs({ projectId: "not-a-uuid" });
      throw new Error("expected validation to throw");
    } catch (error) {
      expect(error).toMatchObject({
        status: 422,
        code: "validation_error",
        details: [{ field: "project_id" }],
      });
    }
  });

  it.each([0, 51, -1, 1.5])(
    "rejects an out-of-range recent limit (%s) with the shared 422 envelope",
    (recentLimit) => {
      try {
        validateCollaborationDomainOverviewArgs({ recentLimit });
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

describe("collaborationDomainOverviewQueryParams", () => {
  it("returns undefined params when unscoped", () => {
    expect(collaborationDomainOverviewQueryParams()).toEqual({
      project_id: undefined,
      recent_limit: undefined,
    });
  });

  it("forwards the project scope and page bound", () => {
    expect(collaborationDomainOverviewQueryParams({ projectId: P2, recentLimit: 2 })).toEqual({
      project_id: P2,
      recent_limit: 2,
    });
  });
});
