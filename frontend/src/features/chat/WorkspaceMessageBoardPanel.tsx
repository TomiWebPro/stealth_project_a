import { useState } from "react";
import { useWorkspaceMessages } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { MessageRole, WorkspaceMessageBoard } from "../../lib/types";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  buildWorkspaceMessageBoardOptions,
  hasWorkspaceMessageBoardData,
  WORKSPACE_MESSAGE_BOARD_LIMITS,
  WORKSPACE_MESSAGE_BOARD_ROLE_FILTERS,
  workspaceMessageBoardEmptyDescription,
  workspaceMessageBoardGeneratedAtLabel,
  workspaceMessageBoardRoleBreakdown,
  workspaceMessageBoardRoleChipLabel,
  workspaceMessageBoardRows,
  workspaceMessageBoardSummary,
  type WorkspaceMessageBoardBreakdownChip,
  type WorkspaceMessageBoardRowModel,
} from "./workspaceMessageBoardHelpers";

function BreakdownStrip({
  chips,
}: {
  readonly chips: readonly WorkspaceMessageBoardBreakdownChip[];
}) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Message-role breakdown">
      <span className="text-2xs text-content-subtle">By role</span>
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
  readonly row: WorkspaceMessageBoardRowModel;
  readonly onOpen: (row: WorkspaceMessageBoardRowModel) => void;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <div className="flex shrink-0 flex-col items-end gap-1">
        <Badge tone={row.roleTone}>{row.roleLabel}</Badge>
        <span className="text-2xs text-content-subtle">{row.positionLabel}</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate text-sm font-medium text-content" title={row.conversationTitle}>
            {row.conversationTitle}
          </span>
          <Badge tone={row.statusTone}>{row.statusLabel}</Badge>
          {row.hasAttachments ? (
            <span className="text-2xs text-content-muted">{row.attachmentLabel}</span>
          ) : null}
          {row.hasOperation ? (
            <span className="text-2xs text-content-muted" title={row.operationLabel}>
              {row.operationLabel}
            </span>
          ) : null}
        </div>
        <p
          className={`mt-1 truncate text-xs ${row.hasPreview ? "text-content-muted" : "text-content-subtle italic"}`}
          title={row.excerpt}
        >
          {row.excerpt}
        </p>
        <p className="mt-0.5 truncate text-2xs text-content-subtle" title={row.projectName}>
          {row.projectName}
        </p>
        <p className="mt-0.5 truncate text-2xs text-content-subtle" title={row.countsLabel}>
          {row.countsLabel}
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
  role,
  projectScoped,
  limit,
  onLimitChange,
}: {
  readonly board: WorkspaceMessageBoard;
  readonly role: MessageRole | undefined;
  readonly projectScoped: boolean;
  readonly limit: number;
  readonly onLimitChange: (value: number) => void;
}) {
  const navigate = useUiStore((s) => s.navigate);
  const rows = workspaceMessageBoardRows(board);
  const generatedAt = workspaceMessageBoardGeneratedAtLabel(board);

  return (
    <div className="space-y-3">
      <BreakdownStrip chips={workspaceMessageBoardRoleBreakdown(board)} />
      {!hasWorkspaceMessageBoardData(board) ? (
        <EmptyState
          title="No messages on the board"
          description={workspaceMessageBoardEmptyDescription(Boolean(role), projectScoped)}
        />
      ) : (
        <>
          <ol className="divide-y divide-line rounded-md border border-line">
            {rows.map((row) => (
              <BoardRow
                key={row.id}
                row={row}
                onOpen={(target) =>
                  navigate("chat", {
                    conversationId: target.conversationId,
                    projectId: target.projectId,
                  })
                }
              />
            ))}
          </ol>
          {generatedAt ? (
            <p className="text-2xs text-content-subtle">Board generated {generatedAt}.</p>
          ) : null}
        </>
      )}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Message rows to show">
        <span className="text-2xs text-content-subtle">Show</span>
        {WORKSPACE_MESSAGE_BOARD_LIMITS.map((value) => (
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

export interface WorkspaceMessageBoardPanelProps {
  /** Optional project scope; omitted renders the workspace-wide board. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative workspace message board (C626 backend / C628 mocks / C629 CI
 * follow-up), backed by the `useWorkspaceMessages` query hook so the same view
 * works in mock and live mode. Role and page-size chips drive the query; rows
 * show canonical single-message overview identity, counts and content previews
 * with a zero-filled whole-scope role breakdown. Renders explicit loading,
 * error, missing-data, empty and populated states, and derives every display
 * value in `workspaceMessageBoardHelpers`. Rows deep-link to the existing chat
 * route with the selected conversation and project scope; no new route is added.
 */
export function WorkspaceMessageBoardPanel({
  projectId,
  title = "Workspace message board",
  description = "Newest-first messages with authoritative overview counts and a zero-filled role breakdown.",
}: WorkspaceMessageBoardPanelProps) {
  const [limit, setLimit] = useState(20);
  const [role, setRole] = useState<MessageRole | undefined>(undefined);
  const { data, isPending, isError, error, refetch } = useWorkspaceMessages(
    buildWorkspaceMessageBoardOptions(role, projectId, limit),
  );
  const rows = workspaceMessageBoardRows(data);
  const summary = workspaceMessageBoardSummary(rows, data?.total);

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
          aria-label="Workspace message board role filter"
        >
          <span className="text-2xs text-content-subtle">Role</span>
          {WORKSPACE_MESSAGE_BOARD_ROLE_FILTERS.map((value) => (
            <Button
              key={value ?? "all"}
              variant={role === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={role === value}
              onClick={() => setRole(value)}
            >
              {workspaceMessageBoardRoleChipLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading workspace message board">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load the message board"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Message board unavailable"
            description="No workspace message board could be resolved right now."
          />
        ) : (
          <BoardContent
            board={data}
            role={role}
            projectScoped={Boolean(projectId)}
            limit={limit}
            onLimitChange={setLimit}
          />
        )}
      </div>
    </Card>
  );
}
