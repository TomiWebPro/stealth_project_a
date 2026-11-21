import { useState } from "react";
import { useTagFeed } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  buildTagFeedOptions,
  tagFeedCountLabel,
  tagFeedEmptyDescription,
  tagFeedGeneratedAtLabel,
  tagFeedRows,
  tagFeedSummary,
  TAG_FEED_LIMITS,
  type TagFeedRow,
} from "./tagFeedHelpers";

function TagRow({ row }: { readonly row: TagFeedRow }) {
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <Badge tone="accent">{row.tagLabel}</Badge>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-content-muted">
        <span title="Live assets carrying this tag">{tagFeedCountLabel(row.assetCount, "asset")}</span>
        <span title="Projects with an asset carrying this tag">
          {tagFeedCountLabel(row.projectCount, "project")}
        </span>
      </div>
      <time className="shrink-0 text-2xs text-content-subtle" dateTime={row.newestAssetAt}>
        {row.relativeTime}
      </time>
    </li>
  );
}

export interface TagFeedPanelProps {
  /** Optional project scope; omitted renders the workspace-wide feed. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative tag feed (C325/C327/C328 follow-up), backed by the `useTagFeed`
 * query hook so the same view works in mock and live mode. Renders explicit
 * loading, error, missing-data, empty and populated states; every display value
 * is derived in `tagFeedHelpers`. Rows stay read-only because there is no
 * tag-detail route; no new route was added.
 */
export function TagFeedPanel({
  projectId,
  title = "Tag feed",
  description = "Newest-first distinct tags derived from the authoritative asset store.",
}: TagFeedPanelProps) {
  const [limit, setLimit] = useState(25);
  const { data, isPending, isError, error, refetch } = useTagFeed(
    buildTagFeedOptions(projectId, limit),
  );
  const rows = tagFeedRows(data);
  const summary = tagFeedSummary(rows, data?.total);
  const generatedAt = tagFeedGeneratedAtLabel(data);

  return (
    <Card>
      <div className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <SectionHeader title={title} description={rows.length === 0 ? description : summary} />
          <Button variant="secondary" size="sm" onClick={() => void refetch()}>
            Refresh
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Tag rows to show">
          <span className="text-2xs text-content-subtle">Show</span>
          {TAG_FEED_LIMITS.map((value) => (
            <Button
              key={value}
              variant={limit === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={limit === value}
              onClick={() => setLimit(value)}
            >
              {value}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line">
        {isPending ? (
          <div className="space-y-3 p-4" aria-busy="true" aria-label="Loading tags">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : isError ? (
          <div className="p-4">
            <EmptyState
              title="Could not load tags"
              description={errorMessage(error)}
              action={
                <Button variant="primary" size="sm" onClick={() => void refetch()}>
                  Try again
                </Button>
              }
            />
          </div>
        ) : !data ? (
          <div className="p-4">
            <EmptyState
              title="Tag feed unavailable"
              description="No authoritative tag feed could be resolved right now."
            />
          </div>
        ) : rows.length === 0 ? (
          <div className="p-4">
            <EmptyState title="No tags in this scope" description={tagFeedEmptyDescription(Boolean(projectId))} />
          </div>
        ) : (
          <>
            <ol className="divide-y divide-line">
              {rows.map((row) => (
                <TagRow key={row.key} row={row} />
              ))}
            </ol>
            {generatedAt ? (
              <p className="border-t border-line px-4 py-2 text-2xs text-content-subtle">
                Feed generated {generatedAt}.
              </p>
            ) : null}
          </>
        )}
      </div>
    </Card>
  );
}
