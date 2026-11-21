/**
 * Authoritative user/account feed contracts.
 * Mirrors backend/app/schemas/user_feed.py — do not change one side without the other.
 */

import type { Email, Timestamp, Uuid } from "./common";

/** One registered account projected from the authoritative store. */
export interface UserFeedItem {
  user_id: Uuid;
  email: Email;
  display_name: string;
  avatar_url?: string | null;
  membership_count: number;
  created_at: Timestamp;
}

/** A bounded, newest-first page of accounts with a whole-scope total. */
export interface UserFeed {
  items?: UserFeedItem[];
  total: number;
  generated_at: Timestamp;
}
