/**
 * Authoritative membership feed contracts.
 * Mirrors backend/app/schemas/membership_feed.py — do not change one side without the other.
 */

import type { Email, Timestamp, Uuid } from "./common";
import type { MemberRole } from "./auth";

/** One org membership projected from the authoritative stores. */
export interface MembershipFeedItem {
  org_id: Uuid;
  org_name: string;
  org_slug: string;
  user_id: Uuid;
  email: Email;
  display_name: string;
  avatar_url?: string | null;
  role: MemberRole;
  joined_at: Timestamp;
}

/** A bounded, newest-first page of memberships with a whole-scope total. */
export interface MembershipFeed {
  items?: MembershipFeedItem[];
  total: number;
  generated_at: Timestamp;
}
