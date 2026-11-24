import { useState } from "react";
import { useWorkspaceConversationBoard } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { MessageRole, WorkspaceConversationBoard } from "../../lib/types";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  buildWorkspaceConversationBoardOptions,
  hasWorkspaceConversationBoardData,
  WORKSPACE_CONVERSATION_BOARD_LIMITS,
  WORKSPACE_CONVERSATION_BOARD_ROLE_FILTERS,
  workspaceConversationBoardEmptyDescription,
  workspaceConversationBoardGeneratedAtLabel,
  workspaceConversationBoardRoleBreakdown,
  workspaceConversationBoardRoleChipLabel,
  workspaceConversationBoardRows,
  workspaceConversationBoardSummary,
  type WorkspaceConversationBoardBreakdownChip,
  type WorkspaceConversationBoardRowModel,
} from "./workspaceConversationBoardHelpers";

function BreakdownStrip({
  label,
  chips,
}: {
  readonly label: string;
  readonly chips: readonly WorkspaceConversationBoardBreakdownChip[];
}) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={label}>
      <span className="text-2xs text-content-subtle">{label}</span>
      {chips.map((chip) => (
        <Badge key={chip.key} tone={chip.tone}>
          {`${chip.label}: ${chip.count}`}
        </Badge>
      ))}
    </div>
  );
}

function BoardRow({
  row,
  onOpen,
}: {
  readonly row: WorkspaceConversationBoardRowModel;
  readonly onOpen: (row: WorkspaceConversationBoardRowModel) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Badge tone={row.roleTone}>{row.roleLabel}</Badge>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-sm font-medium text-content" title={row.title}>
            {row.title}
          </p>
          <span className="text-xs text-content-muted">{row.messageLabel}</span>
        </div>
        <p className="mt-1 truncate text-xs text-content-muted" title={row.projectName}>
          {row.projectName}
        </p>
        <p className="mt-0.5 truncate text-2xs text-content-subtle" title={row.countsLabel}>
          {row.countsLabel}
        </p>
        <p
          className={`mt-1 truncate text-xs ${row.hasPreview ? "text-content-muted" : "text-content-subtle italic"}`}
          title={row.excerpt}
        >
          {row.excerpt}
        </p>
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

function BoardContent({
  board,
  projectScoped,
  role,
  limit,
  onLimitChange,
}: {
  readonly board: WorkspaceConversationBoard;
  readonly projectScoped: boolean;
  readonly role: MessageRole | undefined;
  readonly limit: number;
  readonly onLimitChange: (value: number) => void;
}) {
  const navigate = useUiStore((s) => s.navigate);
  const rows = workspaceConversationBoardRows(board);
  const generatedAt = workspaceConversationBoardGeneratedAtLabel(board);

  return (
    <div className="space-y-3">
      <BreakdownStrip
        label="Last-message role breakdown"
        chips={workspaceConversationBoardRoleBreakdown(board)}
      />
      {!hasWorkspaceConversationBoardData(board) ? (
        <EmptyState
          title="No conversations on the board"
          description={workspaceConversationBoardEmptyDescription(Boolean(role), projectScoped)}
        />
      ) : (
        <>
          <ol className="divide-y divide-line rounded-md border border-line">
            {rows.map((row) => (
              <BoardRow
                key={row.id}
                row={row}
                onOpen={(target) => navigate("chat", { conversationId: target.conversationId })}
              />
            ))}
          </ol>
          {generatedAt ? (
            <p className="text-2xs text-content-subtle">Board generated {generatedAt}.</p>
          ) : null}
        </>
      )}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Conversation rows to show">
        <span className="text-2xs text-content-subtle">Show</span>
        {WORKSPACE_CONVERSATION_BOARD_LIMITS.map((value) => (
          <Button
            key={value}
            variant={limit === value ? "primary" : "secondary"}
            size="sm"
            aria-pressed={limit === value}
            onClick={() => onLimitChange(value)}
          >
            {value}
          </Button>
        ))}
      </div>
    </div>
  );
}

export interface WorkspaceConversationBoardPanelProps {
  /** Optional project scope; omitted renders the workspace-wide board. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative workspace conversation board (C597 backend / C598 mocks
 * follow-up), backed by the `useWorkspaceConversationBoard` query hook so the
 * same view works in mock and live mode. Role and page-size chips drive the
 * query; rows show canonical single-conversation overview identity, counts and
 * last-message excerpts with a zero-filled whole-scope role breakdown. Renders
 * explicit loading, error, missing-data, empty and populated states, and derives
 * every display value in `workspaceConversationBoardHelpers`. Rows deep-link to
 * the existing chat route with the selected conversation; no new route is added.
 */
export function WorkspaceConversationBoardPanel({
  projectId,
  title = "Workspace conversation board",
  description = "Newest-first conversations with authoritative overview counts and a zero-filled last-message-role breakdown.",
}: WorkspaceConversationBoardPanelProps) {
  const [limit, setLimit] = useState(20);
  const [role, setRole] = useState<MessageRole | undefined>(undefined);
  const { data, isPending, isError, error, refetch } = useWorkspaceConversationBoard(
    buildWorkspaceConversationBoardOptions(role, projectId, limit),
  );
  const rows = workspaceConversationBoardRows(data);
  const summary = workspaceConversationBoardSummary(rows, data?.total);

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
          aria-label="Workspace conversation board role filter"
        >
          <span className="text-2xs text-content-subtle">Last message role</span>
          {WORKSPACE_CONVERSATION_BOARD_ROLE_FILTERS.map((value) => (
            <Button
              key={value ?? "all"}
              variant={role === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={role === value}
              onClick={() => setRole(value)}
            >
              {workspaceConversationBoardRoleChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading workspace conversation board">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load the conversation board"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Conversation board unavailable"
            description="No workspace conversation board could be resolved right now."
          />
        ) : (
          <BoardContent
            board={data}
            projectScoped={Boolean(projectId)}
            role={role}
            limit={limit}
            onLimitChange={setLimit}
          />
        )}
      </div>
    </Card>
  );
}
