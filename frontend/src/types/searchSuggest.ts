/**
 * Authoritative cross-domain search autocomplete contracts.
 * Mirrors backend/app/schemas/search_suggest.ts — do not change one side without the other.
 */

import type { Uuid } from "./common";
import type { SearchResultKind } from "./search";

/** One compact autocomplete suggestion; `id` is stable across refetches. */
export interface SearchSuggestItem {
  kind: SearchResultKind;
  id: Uuid;
  label: string;
  sublabel?: string | null;
  score?: number;
}

/** Ranked, best-first autocomplete suggestions for one query. */
export interface SearchSuggestResponse {
  query: string;
  suggestions?: SearchSuggestItem[];
  total: number;
}
