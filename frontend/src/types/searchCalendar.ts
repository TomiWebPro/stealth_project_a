/**
 * Authoritative search-document calendar contracts.
 * Mirrors backend/app/schemas/search_calendar.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";
import type { SearchKindCount } from "./searchStats";

/** Searchable documents with the same UTC calendar day (YYYY-MM-DD). */
export interface SearchCalendarDay {
  date: string;
  count: number;
  by_kind?: SearchKindCount[];
}

/** Newest-first page of active days plus whole-scope document totals. */
export interface SearchCalendar {
  days?: SearchCalendarDay[];
  total: number;
  total_documents: number;
  by_kind?: SearchKindCount[];
  newest_document_at?: Timestamp | null;
  generated_at: Timestamp;
}
