import { useState } from "react";
import { useMessageFeed } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { MessageRole } from "../../lib/types";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  buildMessageFeedOptions,
  messageFeedEmptyDescription,
  messageFeedGeneratedAtLabel,
  messageFeedRoleChipLabel,
  messageFeedRows,
  messageFeedSummary,
  MESSAGE_FEED_LIMITS,
  MESSAGE_FEED_ROLE_FILTERS,
  type MessageFeedRow,
} from "./messageFeedHelpers";

function MessageRow({
  row,
  onOpen,
}: {
  readonly row: MessageFeedRow;
  readonly onOpen: (row: MessageFeedRow) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Badge tone={row.roleTone}>{row.roleLabel}</Badge>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-content" title={row.conversationTitle}>
          {row.conversationTitle}
        </p>
        <p className="truncate text-xs text-content-muted" title={row.projectName}>
          {row.projectName}
          {" · "}
          <Badge tone={row.statusTone}>{row.statusLabel}</Badge>
          {row.hasAttachments ? (
            <>
              {" · "}
              <span title="Message attachments">{row.attachmentLabel}</span>
            </>
          ) : null}
        </p>
        <p
          className={`mt-1 truncate text-xs ${row.hasPreview ? "text-content-muted" : "text-content-subtle italic"}`}
          title={row.preview}
        >
          {row.preview}
        </p>
        {row.operationId ? (
          <p className="mt-1 truncate text-2xs text-content-subtle" title={row.operationId}>
            {row.operationLabel}
          </p>
        ) : null}
      </div>
      <div className="shrink-0 text-right">
        <time className="block text-2xs text-content-subtle" dateTime={row.timestamp}>
          {row.relativeTime}
        </time>
        <div className="mt-1 flex justify-end">
          <Button variant="secondary" size="sm" onClick={() => onOpen(row)}>
            Open
          </Button>
        </div>
      </div>
    </li>
  );
}

export interface MessageFeedPanelProps {
  /** Optional project scope; omitted renders the workspace-wide feed. */
  readonly projectId?: string;
  /** Optional conversation scope; omitted renders messages from every conversation. */
  readonly conversationId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative message feed (C329/C331/C332 follow-up), backed by the
 * `useMessageFeed` query hook so the same view works in mock and live mode.
 * Supports role and page-size filters, renders explicit loading, error,
 * missing-data, empty and populated states, and derives every display value in
 * `messageFeedHelpers`. Rows deep-link to the existing chat route with the
 * message's conversation selected, adding no new route.
 */
export function MessageFeedPanel({
  projectId,
  conversationId,
  title = "Messages",
  description = "Newest-first messages derived from the authoritative conversation store.",
}: MessageFeedPanelProps) {
  const [limit, setLimit] = useState(25);
  const [role, setRole] = useState<MessageRole | undefined>(undefined);
  const navigate = useUiStore((s) => s.navigate);

  const { data, isPending, isError, error, refetch } = useMessageFeed(
    buildMessageFeedOptions(projectId, conversationId, role, limit),
  );
  const rows = messageFeedRows(data);
  const summary = messageFeedSummary(rows, data?.total);
  const generatedAt = messageFeedGeneratedAtLabel(data);

  return (
    <Card>
      <div className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <SectionHeader title={title} description={rows.length === 0 ? description : summary} />
          <Button variant="secondary" size="sm" onClick={() => void refetch()}>
            Refresh
          </Button>
        </div>
        <div
          className="mt-3 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Message role filter"
        >
          <span className="text-2xs text-content-subtle">Role</span>
          {MESSAGE_FEED_ROLE_FILTERS.map((value) => (
            <Button
              key={value ?? "all"}
              variant={role === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={role === value}
              onClick={() => setRole(value)}
            >
              {messageFeedRoleChipLabel(value)}
            </Button>
          ))}
        </div>
        <div
          className="mt-2 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Message rows to show"
        >
          <span className="text-2xs text-content-subtle">Show</span>
          {MESSAGE_FEED_LIMITS.map((value) => (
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
          <div className="space-y-3 p-4" aria-busy="true" aria-label="Loading messages">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : isError ? (
          <div className="p-4">
            <EmptyState
              title="Could not load messages"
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
              title="Message feed unavailable"
              description="No authoritative message feed could be resolved right now."
            />
          </div>
        ) : rows.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="No messages yet"
              description={messageFeedEmptyDescription(Boolean(conversationId), Boolean(projectId), Boolean(role))}
            />
          </div>
        ) : (
          <>
            <ol className="divide-y divide-line">
              {rows.map((row) => (
                <MessageRow
                  key={row.id}
                  row={row}
                  onOpen={(target) => navigate("chat", { conversationId: target.conversationId })}
                />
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
