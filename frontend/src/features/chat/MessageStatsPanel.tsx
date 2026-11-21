import { useState } from "react";
import { useMessageStats } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { MessageRole, MessageStatus } from "../../lib/types";
import { Badge, type BadgeTone } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import {
  buildMessageStatsOptions,
  hasMessageStatsData,
  MESSAGE_STATS_ROLE_FILTERS,
  MESSAGE_STATS_STATUS_FILTERS,
  messageStatsCards,
  messageStatsConversationRows,
  messageStatsEmptyDescription,
  messageStatsFilterChipLabel,
  messageStatsGeneratedAtLabel,
  messageStatsNewestLabel,
  messageStatsRoleRows,
  messageStatsStatusRows,
  messageStatsSummary,
  type MessageStatsConversationRow,
} from "./messageStatsHelpers";

/** Shared shape for a role/status distribution row. */
interface DistributionRow {
  readonly label: string;
  readonly count: number;
  readonly fraction: number;
  readonly percent: number;
  readonly tone: BadgeTone;
}

function StatGrid({ stats }: { readonly stats: ReturnType<typeof messageStatsCards> }) {
  return (
    <section
      aria-label="Message totals"
      className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5"
    >
      {stats.map((card) => (
        <div key={card.key} className="rounded-md border border-line bg-surface-raised p-3">
          <p className="text-2xs font-semibold uppercase tracking-wider text-content-subtle">
            {card.label}
          </p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-content">{card.value}</p>
          <p className="mt-0.5 text-2xs text-content-muted">{card.hint}</p>
        </div>
      ))}
    </section>
  );
}

function DistributionRows({
  rows,
  label,
}: {
  readonly rows: readonly DistributionRow[];
  readonly label: string;
}) {
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={`${label}-${row.label}`} className="flex items-center gap-3">
          <span className="w-20 shrink-0">
            <Badge tone={row.tone}>{row.label}</Badge>
          </span>
          <ProgressBar value={row.fraction} label={`${row.label} share`} className="flex-1" />
          <span className="w-8 shrink-0 text-right text-xs tabular-nums text-content">
            {row.count}
          </span>
          <span className="w-9 shrink-0 text-right text-2xs tabular-nums text-content-subtle">
            {row.percent}%
          </span>
        </li>
      ))}
    </ul>
  );
}

function ConversationRows({ rows }: { readonly rows: readonly MessageStatsConversationRow[] }) {
  return (
    <ol className="space-y-2">
      {rows.map((row) => (
        <li key={row.id} className="flex items-center gap-3">
          <span className="min-w-0 flex-1 truncate text-sm text-content" title={row.title}>
            {row.title}
          </span>
          <ProgressBar
            value={row.fraction}
            label={`${row.title} message share`}
            className="max-w-40 flex-1"
          />
          <span className="w-20 shrink-0 text-right text-2xs tabular-nums text-content-muted">
            {row.countLabel}
          </span>
        </li>
      ))}
    </ol>
  );
}

export interface MessageStatsPanelProps {
  /** Optional project scope; omitted renders the workspace-wide snapshot. */
  readonly projectId?: string;
  /** Optional conversation scope; omitted renders messages from every conversation. */
  readonly conversationId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative message metrics (C333/C335/C336 follow-up), backed by the
 * `useMessageStats` query hook so the same view works in mock and live mode.
 * Supports conversation/project scopes and role/status filters, renders explicit
 * loading, error, missing-data, empty and populated states, and derives every
 * display value in `messageStatsHelpers`. No new route is added.
 */
export function MessageStatsPanel({
  projectId,
  conversationId,
  title = "Message stats",
  description = "Authoritative message metrics derived from the conversation and message stores.",
}: MessageStatsPanelProps) {
  const [role, setRole] = useState<MessageRole | undefined>(undefined);
  const [status, setStatus] = useState<MessageStatus | undefined>(undefined);

  const { data, isPending, isError, error, refetch } = useMessageStats(
    buildMessageStatsOptions(projectId, conversationId, role, status),
  );

  const cards = messageStatsCards(data);
  const roleRows = messageStatsRoleRows(data);
  const statusRows = messageStatsStatusRows(data);
  const conversationRows = messageStatsConversationRows(data);
  const summary = messageStatsSummary(data);
  const newestLabel = messageStatsNewestLabel(data);
  const generatedAtLabel = messageStatsGeneratedAtLabel(data);
  const populated = hasMessageStatsData(data);
  const emptyDescription = messageStatsEmptyDescription(
    Boolean(conversationId),
    Boolean(projectId),
    role !== undefined || status !== undefined,
  );

  return (
    <Card>
      <div className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <SectionHeader title={title} description={populated ? summary : description} />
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
          {MESSAGE_STATS_ROLE_FILTERS.map((value) => (
            <Button
              key={value ?? "all"}
              variant={role === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={role === value}
              onClick={() => setRole(value)}
            >
              {messageStatsFilterChipLabel(value)}
            </Button>
          ))}
        </div>
        <div
          className="mt-2 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Message status filter"
        >
          <span className="text-2xs text-content-subtle">Status</span>
          {MESSAGE_STATS_STATUS_FILTERS.map((value) => (
            <Button
              key={value ?? "all"}
              variant={status === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={status === value}
              onClick={() => setStatus(value)}
            >
              {messageStatsFilterChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading message statistics">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
              {Array.from({ length: 5 }, (_, index) => (
                <Skeleton key={index} className="h-20" />
              ))}
            </div>
            <div className="grid gap-6 lg:grid-cols-2">
              <Skeleton className="h-40" />
              <Skeleton className="h-40" />
            </div>
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load message statistics"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Statistics unavailable"
            description="Message metrics are not available right now."
          />
        ) : (
          <div className="space-y-6">
            <StatGrid stats={cards} />
            {!populated ? (
              <EmptyState title="No messages yet" description={emptyDescription} />
            ) : (
              <>
                <div className="grid gap-6 lg:grid-cols-2">
                  <section aria-label="Messages by role" className="rounded-md border border-line p-4">
                    <h3 className="mb-3 text-sm font-medium text-content">Messages by role</h3>
                    <DistributionRows rows={roleRows} label="role" />
                  </section>
                  <section
                    aria-label="Messages by delivery status"
                    className="rounded-md border border-line p-4"
                  >
                    <h3 className="mb-3 text-sm font-medium text-content">Messages by status</h3>
                    <DistributionRows rows={statusRows} label="status" />
                  </section>
                </div>
                {conversationRows.length > 0 ? (
                  <section
                    aria-label="Messages by conversation"
                    className="rounded-md border border-line p-4"
                  >
                    <h3 className="mb-3 text-sm font-medium text-content">Busiest conversations</h3>
                    <ConversationRows rows={conversationRows} />
                  </section>
                ) : null}
                {newestLabel ? (
                  <p className="text-2xs text-content-subtle">Newest message {newestLabel}.</p>
                ) : null}
              </>
            )}
            {generatedAtLabel ? (
              <p className="text-2xs text-content-subtle">Metrics generated {generatedAtLabel}.</p>
            ) : null}
          </div>
        )}
      </div>
    </Card>
  );
}
