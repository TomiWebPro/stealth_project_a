/**
 * Authoritative capability feed contracts.
 * Mirrors backend/app/schemas/capability_feed.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";

/** One capability projected from the catalog/provider-advertisement union. */
export interface CapabilityFeedItem {
  operation_id: string;
  in_catalog: boolean;
  catalog_title?: string | null;
  catalog_version?: string | null;
  provider_ids?: string[];
  provider_count: number;
  advertised_versions?: string[];
  available: number;
  degraded: number;
  unavailable: number;
  schema_match: boolean;
}

/** A bounded, deterministic page of capabilities with a whole-scope total. */
export interface CapabilityFeed {
  items?: CapabilityFeedItem[];
  total: number;
  generated_at: Timestamp;
}
