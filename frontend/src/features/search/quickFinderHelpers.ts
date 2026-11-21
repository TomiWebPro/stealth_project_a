/**
 * Display-model helpers for the Cmd/Ctrl+K quick finder (C23 follow-up).
 *
 * The palette combines three sources: the static navigation model (screens),
 * compact autocomplete suggestions from `useSearchSuggest` (C353), and ranked
 * cross-domain matches from `useSearch` (projects/assets/conversations). All
 * display values and navigation targets are derived here so the component
 * stays a thin renderer and each mapping is unit-testable without React.
 */

import {
  NAV_GROUPS,
  type RouteId,
  type RouteLocation,
} from "../../navigation/routes";
import type {
  SearchResult,
  SearchResultKind,
  SearchSuggestItem,
} from "../../types";
import type { IconName } from "../../ui/Icon";

/** Where choosing an entry takes the user (deep link via the UI store). */
export interface QuickFinderNavigation {
  readonly route: RouteId;
  readonly params?: Omit<RouteLocation, "route">;
  /** Assets also scope the browser to the owning project before opening detail. */
  readonly assetsProjectId?: string;
}

/** One selectable row in the quick finder. */
export interface PaletteEntry {
  readonly key: string;
  readonly section: "Screens" | "Suggestions" | "Results";
  readonly label: string;
  /** Right-aligned muted context (nav group or entity subtitle). */
  readonly subtitle: string;
  readonly icon: IconName;
  readonly navigation: QuickFinderNavigation;
  /** Optional kind pill, used for cross-domain results and suggestions. */
  readonly badge?: string;
}

const KIND_LABEL: Readonly<Record<SearchResultKind, string>> = {
  project: "Project",
  asset: "Asset",
  conversation: "Conversation",
};

const KIND_ICON: Readonly<Record<SearchResultKind, IconName>> = {
  project: "projects",
  asset: "assets",
  conversation: "chat",
};

/** Human label for a cross-domain result/suggestion kind. */
export function resultKindLabel(kind: SearchResultKind): string {
  return KIND_LABEL[kind];
}

/** Named icon for a cross-domain result/suggestion kind. */
export function resultIcon(kind: SearchResultKind): IconName {
  return KIND_ICON[kind];
}

/**
 * Single source for the entity kind → route mapping so full results and compact
 * autocomplete suggestions can never deep-link to different screens.
 */
function entityNavigation(kind: SearchResultKind, id: string): QuickFinderNavigation {
  switch (kind) {
    case "project":
      return { route: "projects", params: { projectId: id } };
    case "asset":
      return { route: "assets", params: { assetId: id } };
    case "conversation":
      return { route: "chat", params: { conversationId: id } };
  }
}

/** Maps a ranked result to the route + deep-link params that open it. */
export function resultNavigation(result: SearchResult): QuickFinderNavigation {
  const navigation = entityNavigation(result.kind, result.id);
  // Assets additionally scope the browser to their owning project when known.
  if (result.kind === "asset" && result.project_id) {
    return { ...navigation, assetsProjectId: result.project_id };
  }
  return navigation;
}

/**
 * Maps a compact autocomplete suggestion to its route. Suggestions carry no
 * `project_id`, so asset rows open the browser without a project scope.
 */
export function suggestionNavigation(
  suggestion: SearchSuggestItem,
): QuickFinderNavigation {
  return entityNavigation(suggestion.kind, suggestion.id);
}

/** Navigable screens whose label/description/id contains the trimmed query. */
export function screenEntries(query: string): readonly PaletteEntry[] {
  const q = query.trim().toLowerCase();
  const entries: PaletteEntry[] = [];
  for (const group of NAV_GROUPS) {
    for (const item of group.items) {
      const hay = `${item.label} ${item.description} ${item.id}`.toLowerCase();
      if (q.length === 0 || hay.includes(q)) {
        entries.push({
          key: `screen:${item.id}`,
          section: "Screens",
          label: item.label,
          subtitle: group.label,
          icon: item.icon,
          navigation: { route: item.id },
        });
      }
    }
  }
  return entries;
}

/** Normalized display context; blank/null sublabels become empty strings. */
function trimmed(value: string | null | undefined): string {
  return value?.trim() ?? "";
}

/** Render-ready rows for the authoritative compact suggestion page (C353). */
export function suggestionEntries(
  suggestions: readonly SearchSuggestItem[] | undefined,
): readonly PaletteEntry[] {
  if (!suggestions) return [];
  return suggestions.map((suggestion) => ({
    key: `suggest:${suggestion.kind}:${suggestion.id}`,
    section: "Suggestions",
    label: suggestion.label,
    subtitle: trimmed(suggestion.sublabel),
    icon: resultIcon(suggestion.kind),
    navigation: suggestionNavigation(suggestion),
    badge: resultKindLabel(suggestion.kind),
  }));
}

/** Render-ready rows for a ranked full-search response (undefined = not loaded yet). */
export function resultEntries(
  results: readonly SearchResult[] | undefined,
): readonly PaletteEntry[] {
  if (!results) return [];
  return results.map((result) => ({
    key: `result:${result.kind}:${result.id}`,
    section: "Results",
    label: result.title,
    subtitle: trimmed(result.subtitle),
    icon: resultIcon(result.kind),
    navigation: resultNavigation(result),
    badge: resultKindLabel(result.kind),
  }));
}

/** Stable entity identity (kind:id) shared by suggestion and result entry keys. */
function entityKey(entry: PaletteEntry): string {
  return entry.key.replace(/^(suggest|result):/, "");
}

/**
 * Full-search rows that are not already displayed as compact suggestions. Both
 * endpoints reuse the same ranking, so their overlapping top matches are the
 * same entities — this keeps each entity to one row in the combined palette.
 */
export function resultEntriesExcept(
  results: readonly SearchResult[] | undefined,
  exclude: readonly PaletteEntry[],
): readonly PaletteEntry[] {
  const full = resultEntries(results);
  if (exclude.length === 0) return full;
  const excluded = new Set(exclude.map(entityKey));
  return full.filter((entry) => !excluded.has(entityKey(entry)));
}

/** Footer hint describing how many of the authoritative matches are shown. */
export function matchCountLabel(
  total: number | undefined,
  shown: number,
): string | null {
  if (!total || total <= 0 || shown <= 0) return null;
  return `Showing ${shown} of ${total} match${total === 1 ? "" : "es"}`;
}
