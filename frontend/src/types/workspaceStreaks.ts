/**
 * Authoritative workspace activity-streak directory contracts.
 * Mirrors backend/app/schemas/workspace_streaks.py — do not change one side without the other.
 * One request for a zero-filled per-domain current/longest active-day streak.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { Timestamp } from "./common";

/** Coarse display tone derived from a domain's current active-day streak. */
export type WorkspaceStreakTone = "inactive" | "emerging" | "consistent" | "strong";

/** Active-day streak of one domain, from its own calendar derivation. */
export interface WorkspaceStreakEntry {
  domain: WorkspaceDomain;
  current_streak: number;
  longest_streak: number;
  active_days: number;
  tone: WorkspaceStreakTone;
}

/** Zero-filled per-domain streak directory with whole-scope values. */
export interface WorkspaceStreaks {
  streaks?: WorkspaceStreakEntry[];
  active_domains: number;
  longest_streak: number;
  generated_at: Timestamp;
}
